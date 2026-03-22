import mongoose, { Schema, models, Model } from 'mongoose';
import { IStory } from '@/types';

const StorySchema = new Schema<IStory>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    startNodeId: { type: Schema.Types.ObjectId, ref: 'StoryNode' },
    endNodeIds: [{ type: Schema.Types.ObjectId, ref: 'StoryNode' }],
    mainCharacters: [{ type: Schema.Types.ObjectId, ref: 'Character' }],
  },
  { timestamps: true }
);

export const Story: Model<IStory> = models.Story || mongoose.model<IStory>('Story', StorySchema);
