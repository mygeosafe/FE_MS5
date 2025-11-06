import { NextResponse } from 'next/server'
import { getTopPriorityActions, getActionLogs } from '@/lib/db/queries/actions'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '3')
    
    let actions = getTopPriorityActions(limit)
    
    // Attach activity logs to each action
    actions = actions.map(action => ({
      ...action,
      activityLog: getActionLogs(action.id)
    }))
    
    return NextResponse.json(actions)
  } catch (error) {
    console.error('Error fetching top priority actions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch top priority actions' },
      { status: 500 }
    )
  }
}


