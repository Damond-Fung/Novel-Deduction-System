import mongoose, { Schema, Model } from 'mongoose';
import { IChoice } from '@/types';

const ChoiceSchema = new Schema<IChoice>(
  {
    nodeId: { type: Schema.Types.ObjectId, ref: 'StoryNode', required: true },
    description: { type: String, required: true },
    nextNodeId: { type: Schema.Types.ObjectId, ref: 'StoryNode' },
    condition: String,
    recommendationScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Choice: Model<IChoice> = models.Choice || mongoose.model<IChoice>('Choice', ChoiceSchema);
