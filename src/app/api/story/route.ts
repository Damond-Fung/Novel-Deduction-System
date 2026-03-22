import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Story, StoryNode, Character } from '@/lib/models';
import { storyEvolutionService } from '@/lib/services';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { title, description, startContent, characters } = body;

    if (!title || !description || !startContent) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const startNode = new StoryNode({
      storyId: new (await import('mongoose')).Types.ObjectId(),
      content: startContent,
      type: 'main',
      childNodeIds: [],
      depth: 0,
      branchType: 'main',
      isRecommended: true
    });
    await startNode.save();

    const characterIds: any[] = [];
    if (characters && characters.length > 0) {
      for (const charData of characters) {
        const character = new Character({
          storyId: startNode.storyId,
          name: charData.name,
          description: charData.description,
          mainPlotlineNodeId: startNode._id,
          arcNodes: [startNode._id],
          relationships: []
        });
        await character.save();
        characterIds.push(character._id);
      }
    }

    const story = new Story({
      title,
      description,
      startNodeId: startNode._id,
      endNodeIds: [],
      mainCharacters: characterIds
    });
    await story.save();

    startNode.storyId = story._id;
    await startNode.save();

    return NextResponse.json({
      success: true,
      story,
      startNode
    });
  } catch (error: any) {
    console.error('Create story error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create story' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const storyId = searchParams.get('storyId');

    if (!storyId) {
      const stories = await Story.find().limit(20);
      return NextResponse.json({ stories });
    }

    const story = await Story.findById(storyId);
    if (!story) {
      return NextResponse.json({ error: 'Story not found' }, { status: 404 });
    }

    const tree = await storyEvolutionService.getStoryTree(storyId, 5);

    return NextResponse.json({ story, tree });
  } catch (error: any) {
    console.error('Get story error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get story' },
      { status: 500 }
    );
  }
}
