import { NextResponse } from 'next/server'
import { getSuggestedActions } from '@/lib/db/queries/kpis'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const hoursBack = parseInt(searchParams.get('hoursBack') || '24')
    
    const suggestedActions = getSuggestedActions(hoursBack)
    
    return NextResponse.json(suggestedActions)
  } catch (error) {
    console.error('Error fetching suggested actions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch suggested actions' },
      { status: 500 }
    )
  }
}


