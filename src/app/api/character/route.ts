import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Character } from '@/lib/models';
import { characterPlotlineService } from '@/lib/services';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { storyId, name, description } = body;

    if (!storyId || !name || !description) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const character = new Character({
      storyId,
      name,
      description,
      arcNodes: [],
      relationships: []
    });

    await character.save();

    return NextResponse.json({
      success: true,
      character
    });
  } catch (error: any) {
    console.error('Create character error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create character' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const characterId = searchParams.get('characterId');
    const storyId = searchParams.get('storyId');

    if (characterId) {
      const plotline = await characterPlotlineService.getCharacterMainPlotline(characterId);
      return NextResponse.json(plotline);
    }

    if (storyId) {
      const characters = await Character.find({ storyId });
      return NextResponse.json({ characters });
    }

    return NextResponse.json(
      { error: 'Missing characterId or storyId' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Get character error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get character' },
      { status: 500 }
    );
  }
}
