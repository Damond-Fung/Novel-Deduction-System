import { Types } from 'mongoose';
import { Story, StoryNode, Character } from '@/lib/models';
import { glmService } from './glmService';
import { branchRecommendationService } from './branchRecommendationService';

interface StoryProgress {
  storyId: string;
  currentNodeId: string;
  visitedNodeIds: string[];
  characterStates: Map<string, {
    characterId: string;
    name: string;
    currentEmotion: string;
    motivations: string[];
    recentActions: string[];
  }>;
}

class StoryEvolutionService {
  private progressMap: Map<string, StoryProgress> = new Map();

  async initializeStory(storyId: string): Promise<StoryProgress> {
    const story = await Story.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    if (!story.startNodeId) {
      throw new Error('Story has no start node');
    }

    const progress: StoryProgress = {
      storyId,
      currentNodeId: story.startNodeId.toString(),
      visitedNodeIds: [story.startNodeId.toString()],
      characterStates: new Map()
    };

    const characters = await Character.find({ _id: { $in: story.mainCharacters } });
    for (const char of characters) {
      progress.characterStates.set(char._id.toString(), {
        characterId: char._id.toString(),
        name: char.name,
        currentEmotion: '平静',
        motivations: [],
        recentActions: []
      });
    }

    this.progressMap.set(storyId, progress);
    return progress;
  }

  async getProgress(storyId: string): Promise<StoryProgress | null> {
    return this.progressMap.get(storyId) || null;
  }

  async evolveStory(
    storyId: string,
    choice: { branchType: string; targetNodeId?: string; customContent?: string }
  ): Promise<{
    newNode: any;
    updatedCharacterStates: any[];
    nextRecommendations: any[];
  }> {
    let progress = this.progressMap.get(storyId);

    if (!progress) {
      progress = await this.initializeStory(storyId);
    }

    const story = await Story.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    const currentNode = await StoryNode.findById(progress.currentNodeId);
    if (!currentNode) {
      throw new Error('Current node not found');
    }

    let newNodeContent: string;
    let newNodeType: 'main' | 'branch' | 'choice' | 'ending' = 'branch';
    let branchType: 'main' | 'character_arc' | 'sub_story' = 'main';

    if (choice.customContent) {
      newNodeContent = choice.customContent;
      branchType = choice.branchType as any || 'main';
    } else {
      const characterStates = Array.from(progress.characterStates.values());
      const branchResult = await glmService.generateStoryBranches({
        currentContent: currentNode.content,
        storyContext: story.description,
        characterStates: characterStates.map(c => `${c.name}: ${c.currentEmotion}`),
        branchCount: 1
      });

      if (branchResult.branches.length > 0) {
        const selectedBranch = branchResult.branches.find(b => b.branchType === choice.branchType);
        newNodeContent = selectedBranch?.description || branchResult.branches[0].description;
        branchType = (selectedBranch?.branchType || choice.branchType) as any;
      } else {
        newNodeContent = '剧情继续发展...';
      }
    }

    if (progress.visitedNodeIds.length >= 10) {
      newNodeType = 'ending';
    }

    const depth = currentNode.depth + 1;
    const maxDepth = 20;

    const newNode = new StoryNode({
      storyId: new Types.ObjectId(storyId),
      content: newNodeContent,
      type: newNodeType,
      parentNodeId: currentNode._id,
      childNodeIds: [],
      depth,
      branchType,
      relatedCharacters: Array.from(progress.characterStates.keys()).map(id => new Types.ObjectId(id)),
      isRecommended: true
    });

    await newNode.save();

    currentNode.childNodeIds.push(newNode._id);
    await currentNode.save();

    const updatedCharacterStates = await this.updateCharacterStates(
      storyId,
      newNode,
      progress
    );

    progress.currentNodeId = newNode._id.toString();
    progress.visitedNodeIds.push(newNode._id.toString());
    this.progressMap.set(storyId, progress);

    const nextRecommendations = await branchRecommendationService.getRecommendedBranches(
      {
        storyId,
        currentNodeId: newNode._id.toString(),
        depth,
        maxDepth,
        targetEndNodeIds: story.endNodeIds.map(id => id.toString())
      },
      updatedCharacterStates
    );

    return {
      newNode,
      updatedCharacterStates,
      nextRecommendations
    };
  }

  private async updateCharacterStates(
    storyId: string,
    newNode: any,
    progress: StoryProgress
  ): Promise<any[]> {
    const updatedStates: any[] = [];

    for (const [charId, state] of progress.characterStates.entries()) {
      const emotionChanges = ['坚定', '犹豫', '愤怒', '喜悦', '悲伤', '希望', '恐惧'];
      const randomEmotion = emotionChanges[Math.floor(Math.random() * emotionChanges.length)];

      state.currentEmotion = randomEmotion;
      state.recentActions.push(newNode.content.substring(0, 50));

      if (state.recentActions.length > 5) {
        state.recentActions.shift();
      }

      updatedStates.push(state);
    }

    return updatedStates;
  }

  async getStoryTree(
    storyId: string,
    maxDepth: number = 5
  ): Promise<any> {
    const story = await Story.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    const tree = await this.buildTree(story.startNodeId, 0, maxDepth);

    return {
      story,
      tree
    };
  }

  private async buildTree(
    nodeId: any,
    currentDepth: number,
    maxDepth: number
  ): Promise<any> {
    const node = await StoryNode.findById(nodeId);
    if (!node) return null;

    const nodeData: any = {
      _id: node._id,
      content: node.content,
      type: node.type,
      branchType: node.branchType,
      depth: node.depth,
      isRecommended: node.isRecommended,
      children: []
    };

    if (currentDepth < maxDepth && node.childNodeIds.length > 0) {
      const childPromises = node.childNodeIds.map((childId: any) =>
        this.buildTree(childId, currentDepth + 1, maxDepth)
      );
      nodeData.children = await Promise.all(childPromises);
    }

    return nodeData;
  }
}

export const storyEvolutionService = new StoryEvolutionService();
