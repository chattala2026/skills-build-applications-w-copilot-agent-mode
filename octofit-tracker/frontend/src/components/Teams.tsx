import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; mascot?: string; members?: string[] };

async function loadTeams() {
  const response = await getJson<{ teams: Team[] }>('/api/teams');
  return response.teams;
}

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      emptyMessage="No teams yet."
      loadItems={loadTeams}
      getKey={(team) => team._id ?? team.name}
      renderItem={(team) => `${team.name}${team.mascot ? ` (${team.mascot})` : ''} - ${team.members?.length ?? 0} members`}
    />
  );
}
