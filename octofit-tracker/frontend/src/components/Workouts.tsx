import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type WorkoutSuggestion = { title: string; reason: string };
const userEmail = 'mona@example.com';

async function loadWorkoutSuggestions() {
  const response = await getJson<{ suggestions: WorkoutSuggestion[] }>(
    `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`,
  );
  return response.suggestions;
}

export default function Workouts() {
  return (
    <CapabilityCard<WorkoutSuggestion>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      emptyMessage="No workout suggestions available."
      loadItems={loadWorkoutSuggestions}
      getKey={(workout) => workout.title}
      renderItem={(workout) => `${workout.title} - ${workout.reason}`}
    />
  );
}
