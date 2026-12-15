import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';

type Activity = { _id?: string; type: string; minutes: number; points: number };

export default function Activities() {
  const state = useApiResource(() => getJson<{ activities: Activity[] }>('/api/activities'));

  return (
    <section>
      <h2 className="h4">Activities</h2>
      {state.status === 'loading' && <p role="status">Loading activities…</p>}
      {state.status === 'error' && <p role="alert">Unable to load activities. Please try again.</p>}
      {state.status === 'success' && state.data.activities.length === 0 && <p>No activities yet.</p>}
      {state.status === 'success' && state.data.activities.length > 0 && (
        <ul className="list-group">
          {state.data.activities.map((activity, index) => (
            <li key={activity._id ?? index} className="list-group-item">
              {activity.type}: {activity.minutes} minutes, {activity.points} points
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
