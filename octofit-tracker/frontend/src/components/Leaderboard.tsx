import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';

type Entry = { teamId?: string; teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const state = useApiResource(() => getJson<{ leaderboard: Entry[] }>('/api/leaderboard'));

  return (
    <section>
      <h2 className="h4">Leaderboard</h2>
      {state.status === 'loading' && <p role="status">Loading leaderboard…</p>}
      {state.status === 'error' && <p role="alert">Unable to load the leaderboard. Please try again.</p>}
      {state.status === 'success' && state.data.leaderboard.length === 0 && <p>No rankings yet.</p>}
      {state.status === 'success' && state.data.leaderboard.length > 0 && (
        <ul className="list-group">
          {state.data.leaderboard.map((entry) => (
            <li key={entry.teamId ?? entry.rank} className="list-group-item">
              Rank {entry.rank}: {entry.teamName} with {entry.totalPoints} points
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
