import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, required: true, match: /\S/ },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    unique: true,
  },
  team: { type: Schema.Types.ObjectId, ref: 'Team' },
  fitnessGoal: { type: String, required: true, match: /\S/ },
});

export const User = model('User', userSchema);
