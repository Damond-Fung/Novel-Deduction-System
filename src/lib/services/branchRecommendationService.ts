import { Types } from 'mongoose';
import { StoryNode, Character, Choice } from '@/lib/models';
import { BranchRecommendation, BranchType } from '@/types';
import { glmService } from './glmService';

interface CharacterState {
  characterId: string;
  name: string;
  currentEmotion: string;
  motivations: string[];
  recentActions: string[];
}

interface StoryContext {
  storyId: string;
  currentNodeId: string;
  depth: number;
  maxDepth: number;
  targetEndNodeIds: string[];
}

class BranchRecommendationService {
  async getRecommendedBranches(
    context: StoryContext,
    characterStates: CharacterState[]
  ): Promise<BranchRecommendation[]> {
    const currentNode = await StoryNode.findById(context.currentNodeId);
    if (!currentNode) {
      throw new Error('Current node not found');
    }

    const existingChildNodes = await StoryNode.find({
      _id: { $in: currentNode.childNodeIds }
    });

    const recommendations: BranchRecommendation[] = [];

    const mainBranchRecommendation = await this.generateMainBranchRecommendation(
      context,
      currentNode,
      existingChildNodes
    );
    if (mainBranchRecommendation) {
      recommendations.push(mainBranchRecommendation);
    }

    const characterArcRecommendations = await this.generateCharacterArcRecommendations(
      context,
      currentNode,
      characterStates,
      existingChildNodes
    );
    recommendations.push(...characterArcRecommendations);

    const subStoryRecommendations = await this.generateSubStoryRecommendations(
      context,
      currentNode,
      existingChildNodes
    );
    recommendations.push(...subStoryRecommendations);

    return this.sortRecommendations(recommendations, context);
  }

  private async generateMainBranchRecommendation(
    context: StoryContext,
    currentNode: any,
    existingChildNodes: any[]
  ): Promise<BranchRecommendation | null> {
    if (currentNode.type === 'ending') {
      return null;
    }

    const hasMainChild = existingChildNodes.some(
      (n: any) => n.branchType === 'main'
    );

    if (hasMainChild) {
      const mainChild = existingChildNodes.find(
        (n: any) => n.branchType === 'main'
      );
      return {
        nodeId: mainChild!._id.toString(),
        description: '沿主线继续推进剧情',
        branchType: 'main',
        recommendationScore: 100,
        reason: '主线剧情，最直接的推进方式',
        relatedCharacters: currentNode.relatedCharacters.map((c: any) => c.toString())
      };
    }

    if (context.depth >= context.maxDepth * 0.7) {
      return {
        nodeId: 'converge_to_ending',
        description: '收束剧情，接近结局',
        branchType: 'main',
        recommendationScore: 90,
        reason: '剧情已充分展开，可以开始收束',
        relatedCharacters: []
      };
    }

    return {
      nodeId: 'expand_main',
      description: '扩展主线剧情',
      branchType: 'main',
      recommendationScore: 85,
      reason: '继续推进核心故事情节',
      relatedCharacters: currentNode.relatedCharacters.map((c: any) => c.toString())
    };
  }

  private async generateCharacterArcRecommendations(
    context: StoryContext,
    currentNode: any,
    characterStates: CharacterState[],
    existingChildNodes: any[]
  ): Promise<BranchRecommendation[]> {
    const recommendations: BranchRecommendation[] = [];

    for (const charState of characterStates) {
      const hasArcChild = existingChildNodes.some(
        (n: any) =>
          n.branchType === 'character_arc' &&
          n.relatedCharacters.some((c: any) => c.toString() === charState.characterId)
      );

      if (hasArcChild) continue;

      const char = await Character.findById(charState.characterId);
      if (!char) continue;

      const arcResult = await glmService.generateCharacterArc({
        characterName: char.name,
        characterDescription: char.description,
        currentPlotPoint: currentNode.content
      });

      if (arcResult.arcPoints.length > 0) {
        const nextArc = arcResult.arcPoints[0];
        recommendations.push({
          nodeId: `character_arc_${charState.characterId}`,
          description: nextArc.event,
          branchType: 'character_arc',
          recommendationScore: 70 + Math.random() * 20,
          reason: `${char.name}的角色弧线：${nextArc.emotionalChange}`,
          relatedCharacters: [charState.characterId]
        });
      }
    }

    return recommendations;
  }

  private async generateSubStoryRecommendations(
    context: StoryContext,
    currentNode: any,
    existingChildNodes: any[]
  ): Promise<BranchRecommendation[]> {
    if (context.depth < 3 || existingChildNodes.filter((n: any) => n.branchType === 'sub_story').length >= 2) {
      return [];
    }

    const subStoryCount = existingChildNodes.filter(
      (n: any) => n.branchType === 'sub_story'
    ).length;

    if (subStoryCount >= 2) {
      return [];
    }

    return [{
      nodeId: 'sub_story_new',
      description: '开启新的支线故事',
      branchType: 'sub_story',
      recommendationScore: 50,
      reason: '丰富故事世界，增加探索内容',
      relatedCharacters: []
    }];
  }

  private sortRecommendations(
    recommendations: BranchRecommendation[],
    context: StoryContext
  ): BranchRecommendation[] {
    return recommendations.sort((a, b) => {
      let scoreA = a.recommendationScore;
      let scoreB = b.recommendationScore;

      if (a.branchType === 'main') {
        scoreA += 20;
      }

      if (context.depth > context.maxDepth * 0.8) {
        if (a.branchType === 'main' && a.nodeId.includes('converge')) {
          scoreA += 30;
        }
      }

      return scoreB - scoreA;
    });
  }

  async calculateChoiceRecommendation(
    choiceId: string,
    userProfile?: { preferredGenres?: string[] }
  ): Promise<number> {
    const choice = await Choice.findById(choiceId);
    if (!choice) return 0;

    let score = choice.recommendationScore;

    if (userProfile?.preferredGenres) {
      score *= 1.1;
    }

    return Math.min(score, 100);
  }
}

export const branchRecommendationService = new BranchRecommendationService();
