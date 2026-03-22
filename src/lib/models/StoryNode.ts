import mongoose, { Schema, Model, Types } from 'mongoose';
import { IStoryNode, NodeType, BranchType } from '@/types';

const StoryNodeSchema = new Schema<IStoryNode>(
  {
    storyId: { type: Schema.Types.ObjectId, ref: 'Story', required: true },
    content: { type: String, required: true },
    type: { type: String, enum: ['main', 'branch', 'choice', 'ending'] as NodeType[], required: true },
    parentNodeId: { type: Schema.Types.ObjectId, ref: 'StoryNode' },
    childNodeIds: [{ type: Schema.Types.ObjectId, ref: 'StoryNode' }],
    depth: { type: Number, default: 0 },
    branchType: {
      type: String,
      enum: ['main', 'character_arc', 'sub_story'] as BranchType[],
      default: 'main'
    },
    relatedCharacters: [{ type: Schema.Types.ObjectId, ref: 'Character' }],
    isRecommended: { type: Boolean, default: false },
  },
  { timestamps: true }
);

StoryNodeSchema.index({ storyId: 1, depth: 1 });
StoryNodeSchema.index({ storyId: 1, parentNodeId: 1 });

export const StoryNode: Model<IStoryNode> = models.StoryNode || mongoose.model<IStoryNode>('StoryNode', StoryNodeSchema);
