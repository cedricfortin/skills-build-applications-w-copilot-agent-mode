import { isValidObjectId } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

export async function createActivity(input: unknown) {
  const { userId, teamId, type, minutes } = (input ?? {}) as Record<string, unknown>;
  if (typeof userId !== 'string' || !isValidObjectId(userId)) throw httpError(400, 'userId must be a valid id');
  if (typeof teamId !== 'string' || !isValidObjectId(teamId)) throw httpError(400, 'teamId must be a valid id');
  if (typeof type !== 'string' || !type.trim()) throw httpError(400, 'type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) throw httpError(400, 'minutes must be a positive number');

  const [user, team] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  return Activity.create({ user: userId, team: teamId, type: type.trim(), minutes, points: minutes, occurredAt: new Date() });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const { name, mascot, members = [] } = (input ?? {}) as Record<string, unknown>;
  if (typeof name !== 'string' || !name.trim()) throw httpError(400, 'name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw httpError(400, 'mascot is required');
  if (!Array.isArray(members) || !members.every((id) => typeof id === 'string' && isValidObjectId(id))) {
    throw httpError(400, 'members must be an array of valid user ids');
  }

  const memberIds = [...new Set(members as string[])];
  if (memberIds.length && (await User.countDocuments({ _id: { $in: memberIds } })) !== memberIds.length) {
    throw httpError(404, 'One or more members were not found');
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: unknown; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [String(_id), totalPoints]));
  const teams = await Team.find().lean();

  return teams
    .map((team) => ({ teamId: team._id, teamName: team.name, mascot: team.mascot, totalPoints: pointsByTeam.get(String(team._id)) ?? 0 }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

const focusByActivityType: Record<string, string> = {
  run: 'endurance',
  walk: 'endurance',
  cycle: 'endurance',
  swim: 'endurance',
  strength: 'strength',
  lift: 'strength',
};

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError(404, 'User not found');

  const activities = await Activity.find({ user: user._id }).lean();
  const minutesByFocus = new Map<string, number>();
  for (const { type, minutes } of activities) {
    const focus = focusByActivityType[type.toLowerCase()];
    if (focus) minutesByFocus.set(focus, (minutesByFocus.get(focus) ?? 0) + minutes);
  }

  const [topFocus] = [...minutesByFocus.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  const preferredFocus = topFocus ?? user.fitnessGoal;
  const reason = topFocus
    ? `Matches your recent ${topFocus} activity`
    : `Matches your ${user.fitnessGoal} goal`;

  const workouts = await Workout.find().lean();
  return workouts
    .map((workout) => ({ ...workout, matches: workout.focus === preferredFocus }))
    .sort((a, b) => Number(b.matches) - Number(a.matches))
    .map(({ matches, ...workout }) => ({ ...workout, reason: matches ? reason : 'Another option to round out your training' }));
}

export { User };
