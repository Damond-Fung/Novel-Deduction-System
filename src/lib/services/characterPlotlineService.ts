import { Types } from 'mongoose';
import { Character, StoryNode } from '@/lib/models';

interface CharacterArcEvent {
  nodeId: string;
  event: string;
  emotionalChange: string;
  motivation: string;
  impact: 'positive' | 'negative' | 'neutral';
}

class CharacterPlotlineService {
  async getCharacterMainPlotline(
    characterId: string
  ): Promise<{
    character: any;
    arcEvents: CharacterArcEvent[];
    currentState: {
      emotion: string;
      motivation: string;
      relationshipChanges: any[];
    };
  }> {
    const character = await Character.findById(characterId);
    if (!character) {
      throw new Error('Character not found');
    }

    const arcEvents: CharacterArcEvent[] = [];

    if (character.mainPlotlineNodeId) {
      const mainNode = await StoryNode.findById(character.mainPlotlineNodeId);
      if (mainNode) {
        arcEvents.push({
          nodeId: mainNode._id.toString(),
          event: mainNode.content,
          emotionalChange: '起点',
          motivation: '初始动机',
          impact: 'neutral'
        });
      }
    }

    for (const nodeId of character.arcNodes) {
      const node = await StoryNode.findById(nodeId);
      if (node) {
        arcEvents.push({
          nodeId: node._id.toString(),
          event: node.content,
          emotionalChange: '发展',
          motivation: '持续追求',
          impact: 'neutral'
        });
      }
    }

    return {
      character,
      arcEvents,
      currentState: {
        emotion: '未知',
        motivation: '待确定',
        relationshipChanges: []
      }
    };
  }

  async createCharacterArcBranch(
    characterId: string,
    plotPoint: string,
    emotionalDirection: string
  ): Promise<StoryNode> {
    const character = await Character.findById(characterId);
    if (!character) {
      throw new Error('Character not found');
    }

    let parentNodeId = character.mainPlotlineNodeId;

    if (character.arcNodes.length > 0) {
      parentNodeId = character.arcNodes[character.arcNodes.length - 1];
    }

    const newArcNode = new StoryNode({
      storyId: character.storyId,
      content: plotPoint,
      type: 'branch',
      parentNodeId,
      childNodeIds: [],
      depth: 0,
      branchType: 'character_arc',
      relatedCharacters: [character._id],
      isRecommended: true
    });

    await newArcNode.save();

    if (parentNodeId) {
      const parentNode = await StoryNode.findById(parentNodeId);
      if (parentNode) {
        parentNode.childNodeIds.push(newArcNode._id);
        await parentNode.save();
      }
    }

    character.arcNodes.push(newArcNode._id);
    await character.save();

    return newArcNode;
  }

  async evaluateCharacterArcCompletion(
    characterId: string
  ): Promise<{
    isComplete: boolean;
    completionScore: number;
    missingElements: string[];
  }> {
    const character = await Character.findById(characterId);
    if (!character) {
      throw new Error('Character not found');
    }

    const missingElements: string[] = [];
    let completionScore = 0;

    if (character.arcNodes.length >= 3) {
      completionScore += 40;
    } else {
      missingElements.push('足够的角色弧线节点（至少3个）');
    }

    if (character.mainPlotlineNodeId) {
      completionScore += 30;
    } else {
      missingElements.push('主线节点');
    }

    if (character.relationships.length > 0) {
      completionScore += 30;
    } else {
      missingElements.push('人物关系');
    }

    return {
      isComplete: completionScore >= 80,
      completionScore,
      missingElements
    };
  }

  async getCharacterImpactOnStory(
    characterId: string,
    storyId: string
  ): Promise<{
    nodeCount: number;
    branchCount: number;
    emotionalJourney: string[];
    keyPlotPoints: any[];
  }> {
    const characterObjId = new Types.ObjectId(characterId);
    const storyObjId = new Types.ObjectId(storyId);

    const nodes = await StoryNode.find({
      storyId: storyObjId,
      relatedCharacters: characterObjId
    });

    const branchCount = nodes.filter(n => n.branchType === 'character_arc').length;
    const emotionalJourney = nodes.map(n => n.content.substring(0, 100));

    return {
      nodeCount: nodes.length,
      branchCount,
      emotionalJourney: emotionalJourney.slice(0, 5),
      keyPlotPoints: nodes.slice(0, 5).map(n => ({
        content: n.content,
        type: n.type,
        depth: n.depth
      }))
    };
  }
}

export const characterPlotlineService = new CharacterPlotlineService();
