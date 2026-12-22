import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { _id?: string; type: string; minutes: number; points: number };

async function loadActivities() {
  const response = await getJson<{ activities: Activity[] }>('/api/activities');
  return response.activities;
}

export default function Activities() {
  return (
    <CapabilityCard<Activity>
      title="Activities"
      description="Track student activity minutes and points."
      emptyMessage="No activities yet."
      loadItems={loadActivities}
      getKey={(activity) => activity._id ?? `${activity.type}-${activity.minutes}-${activity.points}`}
      renderItem={(activity) => `${activity.type} - ${activity.minutes} minutes - ${activity.points} points`}
    />
  );
}
