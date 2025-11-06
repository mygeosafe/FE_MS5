import { NextResponse } from 'next/server'
import { getAllTags } from '@/lib/db/queries/machines'

/**
 * GET /api/tags
 * Get all available tags for dropdown selection
 */
export async function GET() {
  try {
    const tags = getAllTags()
    return NextResponse.json(tags)
  } catch (error) {
    console.error('Failed to fetch tags:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tags' },
      { status: 500 }
    )
  }
}

