import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Story, StoryNode } from '@/lib/models';
import { storyEvolutionService } from '@/lib/services';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { storyId, branchType, targetNodeId, customContent } = body;

    if (!storyId) {
      return NextResponse.json(
        { error: 'Missing storyId' },
        { status: 400 }
      );
    }

    const result = await storyEvolutionService.evolveStory(storyId, {
      branchType: branchType || 'main',
      targetNodeId,
      customContent
    });

    return NextResponse.json({
      success: true,
      ...result
    });
  } catch (error: any) {
    console.error('Evolve story error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to evolve story' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const storyId = searchParams.get('storyId');
    const maxDepth = parseInt(searchParams.get('maxDepth') || '5');

    if (!storyId) {
      return NextResponse.json(
        { error: 'Missing storyId' },
        { status: 400 }
      );
    }

    const tree = await storyEvolutionService.getStoryTree(storyId, maxDepth);

    return NextResponse.json({ tree });
  } catch (error: any) {
    console.error('Get story tree error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get story tree' },
      { status: 500 }
    );
  }
}
