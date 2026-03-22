import { Types } from 'mongoose';

export type NodeType = 'main' | 'branch' | 'choice' | 'ending';
export type BranchType = 'main' | 'character_arc' | 'sub_story';

export interface IStory {
  _id: Types.ObjectId;
  title: string;
  description: string;
  startNodeId?: Types.ObjectId;
  endNodeIds: Types.ObjectId[];
  mainCharacters: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IStoryNode {
  _id: Types.ObjectId;
  storyId: Types.ObjectId;
  content: string;
  type: NodeType;
  parentNodeId?: Types.ObjectId;
  childNodeIds: Types.ObjectId[];
  depth: number;
  branchType: BranchType;
  relatedCharacters: Types.ObjectId[];
  isRecommended: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICharacter {
  _id: Types.ObjectId;
  storyId: Types.ObjectId;
  name: string;
  description: string;
  mainPlotlineNodeId?: Types.ObjectId;
  arcNodes: Types.ObjectId[];
  relationships: {
    characterId: Types.ObjectId;
    relationshipType: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IChoice {
  _id: Types.ObjectId;
  nodeId: Types.ObjectId;
  description: string;
  nextNodeId?: Types.ObjectId;
  condition?: string;
  recommendationScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BranchRecommendation {
  nodeId: string;
  description: string;
  branchType: BranchType;
  recommendationScore: number;
  reason: string;
  relatedCharacters: string[];
}
