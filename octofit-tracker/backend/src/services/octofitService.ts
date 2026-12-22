import { Activity, Team, User, Workout } from '../models/index.js';
import { Types } from 'mongoose';

type InputRecord = Record<string, unknown>;

function isInputRecord(input: unknown): input is InputRecord {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function inputError(message: string, status = 400) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isInputRecord(input)) throw inputError('Activity details are required');

  const { userId, teamId, type, minutes } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw inputError('A valid userId and teamId are required');
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw inputError('Activity type is required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw inputError('Minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);
  if (!user || !team) throw inputError('The specified user and team must exist');

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isInputRecord(input)) throw inputError('Team details are required');

  const { name, mascot } = input;
  const members = input.members ?? [];
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw inputError('Team name is required');
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw inputError('Team mascot is required');
  }
  if (!Array.isArray(members) || !members.every(isObjectId)) {
    throw inputError('Team members must be valid user IDs');
  }

  const uniqueMemberIds = [...new Set(members)];
  if (uniqueMemberIds.length > 0) {
    const existingMembers = await User.find({ _id: { $in: uniqueMemberIds } }).select('_id').lean();
    if (existingMembers.length !== uniqueMemberIds.length) {
      throw inputError('Every team member must reference an existing user');
    }
  }

  return Team.create({ name, mascot, members: uniqueMemberIds });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw inputError('User not found', 404);

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean(),
    Workout.find().lean(),
  ]);
  const normalizedFocus = (focus: string | undefined) => focus?.trim().toLowerCase();
  const goalFocus = normalizedFocus(user.fitnessGoal);
  const activityType = normalizedFocus(recentActivity?.type);
  const activityFocus = activityType === 'run' || activityType === 'cycle' || activityType === 'walk'
    ? 'endurance'
    : activityType;
  const availableFocuses = new Set(workouts.map((workout) => normalizedFocus(workout.focus)));
  const focus = goalFocus && availableFocuses.has(goalFocus)
    ? goalFocus
    : activityFocus && availableFocuses.has(activityFocus)
      ? activityFocus
      : undefined;

  if (!focus) return [];

  const reason = goalFocus === focus
    ? `Recommended to support your ${user.fitnessGoal} fitness goal.`
    : `Recommended based on your recent ${recentActivity?.type} activity.`;
  return workouts
    .filter((workout) => normalizedFocus(workout.focus) === focus)
    .map((workout) => ({ ...workout, reason }));
}

export { User };
