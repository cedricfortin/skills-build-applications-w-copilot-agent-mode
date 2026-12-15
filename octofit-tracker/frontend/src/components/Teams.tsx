import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';

type Team = { _id?: string; name: string; mascot?: string; members?: unknown[] };

export default function Teams() {
  const state = useApiResource(() => getJson<{ teams: Team[] }>('/api/teams'));

  return (
    <section>
      <h2 className="h4">Teams</h2>
      {state.status === 'loading' && <p role="status">Loading teams…</p>}
      {state.status === 'error' && <p role="alert">Unable to load teams. Please try again.</p>}
      {state.status === 'success' && state.data.teams.length === 0 && <p>No teams yet.</p>}
      {state.status === 'success' && state.data.teams.length > 0 && (
        <ul className="list-group">
          {state.data.teams.map((team, index) => (
            <li key={team._id ?? index} className="list-group-item">
              {team.name}: {team.members?.length ?? 0} members
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
