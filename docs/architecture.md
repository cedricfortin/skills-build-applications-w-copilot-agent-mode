# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Plan recorded before editing code. Work in small, test-driven steps, data tier first, then logic, then presentation. Authentication is out of scope and left as a follow-up challenge.

- Presentation tier decision: Keep the existing components in `frontend/src/components` (`Teams`, `Activities`, `Leaderboard`, `Workouts`) as presentation only, and route all HTTP through the shared client in `frontend/src/api/client.ts` using relative `/api` paths. Each page renders three accessible states: a loading message with `role="status"`, a meaningful empty state, and an error message with `role="alert"`. Implement pages one at a time (Teams, Activities, Leaderboard, Workouts), running the frontend tests after each.
- Logic tier decision: Keep `routes/api.ts` thin (parse the request, call a service, set the status code). Put validation, scoring, and aggregation in `services/octofitService.ts`. Services throw errors carrying a `status` (400 for bad input, 404 for a missing user, team, or email) so the error handler responds with a deliberate 4xx and never a 500 from a Mongoose cast error.
- Data tier decision: Make the Mongoose schemas enforce the contract. `User` requires a meaningful name, email, and goal. `Team` requires `name` and `mascot` and has a `members` array of `User` references. `Activity` requires `user`, `team`, `type`, `minutes`, `points`, and `occurredAt`. `Workout` requires `title`, `focus`, `minutes`, and `difficulty`. Seed data in `src/scripts/seed.ts` provides the users, teams, activities, and workouts that the API relies on.
- Activity tracking approach: `POST /api/activities` accepts `userId`, `teamId`, `type`, and `minutes`. Check ID format with `mongoose.isValidObjectId` and confirm the user and team exist, returning 400 for malformed IDs and 404 for unknown ones. Reject non-positive or non-numeric `minutes` and an empty `type`. Compute `points` from `minutes` and `type` on the server, set `occurredAt` to now, and store `user`, `team`, `type`, and `minutes` as submitted. `GET` lists activities.
- Team management approach: `POST /api/teams` requires a non-empty `name` (400 otherwise) and keeps the submitted `name` and `mascot`. Members are stored as user references and exposed in the response. `GET /api/teams` lists teams with their members.
- Leaderboard approach: Aggregate activity `points` per team with a MongoDB aggregation, join the team name, sort by `totalPoints` descending, and assign a 1-based `rank` after sorting. Return `{ teamName, totalPoints, rank }` entries. Teams with no activity score 0.
- Workout suggestions approach: Look up the user by email (404 if not found) and read their recent activities. Choose a `focus` from the dominant recent activity type, falling back to the user's goal when there is no activity, and return matching workouts first. Every suggestion includes a `reason` that names the activity or goal it is based on.

## Test plan

Run the commands from the repository root. Run the narrowest command for the tier being changed, then the build.

Baseline before implementation: `test:data` had 4 of 5 failing, `test:api` had 4 of 4 failing, and the frontend suite had 15 of 15 failing. Builds were not run at baseline.

| Command | Purpose | What a failure means |
| --- | --- | --- |
| `npm run test:data --prefix octofit-tracker/backend` | Data-tier contract tests | A schema is missing a required field or validation rule. Fix the model before touching the API. |
| `npm run test:api --prefix octofit-tracker/backend` | API contract tests | A route or service does not meet the API contract: wrong status code, wrong response shape, wrong ordering, or a missing `reason`. A 500 means an unhandled error such as a cast error. |
| `npm test --prefix octofit-tracker/frontend` | Presentation contract tests | A page is still the "Implementation pending" placeholder, or is missing its loading, empty, or error state, or does not render the API data. |
| `npm run build --prefix octofit-tracker/backend` | Backend TypeScript build | A type error or import problem in the backend. |
| `npm run build --prefix octofit-tracker/frontend` | Frontend production build | A type error or import problem in the frontend. |

Order of runs: data tests, then API tests, then frontend tests, then both builds. Do not commit or push until the tier's tests pass, because each push to `build-octofit-app` triggers grading.
