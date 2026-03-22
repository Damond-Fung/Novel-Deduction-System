import mongoose, { Schema, Model } from 'mongoose';
import { ICharacter } from '@/types';

const CharacterSchema = new Schema<ICharacter>(
  {
    storyId: { type: Schema.Types.ObjectId, ref: 'Story', required: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    mainPlotlineNodeId: { type: Schema.Types.ObjectId, ref: 'StoryNode' },
    arcNodes: [{ type: Schema.Types.ObjectId, ref: 'StoryNode' }],
    relationships: [{
      characterId: { type: Schema.Types.ObjectId, ref: 'Character' },
      relationshipType: String,
    }],
  },
  { timestamps: true }
);

export const Character: Model<ICharacter> = models.Character || mongoose.model<ICharacter>('Character', CharacterSchema);
