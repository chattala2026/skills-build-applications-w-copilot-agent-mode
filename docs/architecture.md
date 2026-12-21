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

- Presentation tier decision: Keep API access in the shared frontend client and rendering in React components. Each capability page handles loading, empty, and error states accessibly, as well as rendering returned data.
- Logic tier decision: Keep route handlers thin and place validation and business operations in the backend service layer. Return deliberate 4xx responses for invalid input, malformed IDs, missing records, and unknown users; do not expose cast errors as 500 responses.
- Data tier decision: Use Mongoose schemas to enforce required fields and relationships. Default team members to an empty array, and keep seed operations repeatable without deleting unrelated application data.
- Activity tracking approach: Validate the request shape, positive minutes, activity type, and existing user/team IDs before writing. Store the referenced user and team, calculate points at one point per minute (matching the seeded records), and set the occurrence time when creating the activity.
- Team management approach: Require a non-empty name, preserve the submitted name and mascot, and store member references as user IDs. Return members consistently from both creation and listing.
- Leaderboard approach: Aggregate activity points by team, order totals from highest to lowest, include teams with no activity at zero points, and assign ranks starting at 1.
- Workout suggestions approach: Find users by email, consider their recent activities and fitness goal, and return suggestions with a matching focus and an explanatory reason. Return 404 when no user matches.

## Test plan

- `npm run test:data --prefix octofit-tracker/backend` — checks model validation, defaults, and repeatable seeding. Failures point to data-tier schema or seed behavior.
- `npm run test:api --prefix octofit-tracker/backend` — checks endpoint status codes, validation, persistence, response shapes, leaderboard ordering, and suggestions. Failures point to route or service behavior.
- `npm test --prefix octofit-tracker/frontend` — checks API calls, rendered data, and accessible loading, empty, and error states. Failures point to presentation behavior or its API integration.
- `npm run build --prefix octofit-tracker/backend` — checks backend TypeScript compilation; failures indicate type or module integration issues.
- `npm run build --prefix octofit-tracker/frontend` — checks frontend TypeScript compilation and Vite production bundling; failures indicate type or build integration issues.

Before implementation, the data suite had 4 failures and 1 pass, the API suite had 4 failures, and the frontend suite had 15 failures. Treat these as the baseline; rerun the relevant test command after each tier change and require all five commands to pass before considering the implementation complete.
