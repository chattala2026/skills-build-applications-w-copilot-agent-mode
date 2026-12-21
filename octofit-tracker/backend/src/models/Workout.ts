import { Schema, model } from 'mongoose';

const workoutSchema = new Schema({
  title: { type: String, required: true, match: /\S/ },
  focus: { type: String, required: true, match: /\S/ },
  minutes: { type: Number, required: true, min: 0.01 },
  difficulty: { type: String, required: true, match: /\S/ },
});

export const Workout = model('Workout', workoutSchema);
