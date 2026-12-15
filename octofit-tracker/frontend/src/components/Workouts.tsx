import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';

type Suggestion = { _id?: string; title: string; reason: string };

// Demo user from the seed data; a user picker would need authentication, which is out of scope.
const demoUserEmail = 'mona@example.com';

export default function Workouts() {
  const state = useApiResource(() => getJson<{ suggestions: Suggestion[] }>(`/api/workouts/suggestions/${encodeURIComponent(demoUserEmail)}`));

  return (
    <section>
      <h2 className="h4">Workout suggestions</h2>
      {state.status === 'loading' && <p role="status">Loading workout suggestions…</p>}
      {state.status === 'error' && <p role="alert">Unable to load workout suggestions. Please try again.</p>}
      {state.status === 'success' && state.data.suggestions.length === 0 && <p>No workout suggestions yet.</p>}
      {state.status === 'success' && state.data.suggestions.length > 0 && (
        <ul className="list-group">
          {state.data.suggestions.map((suggestion, index) => (
            <li key={suggestion._id ?? index} className="list-group-item">
              {suggestion.title}: {suggestion.reason}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
