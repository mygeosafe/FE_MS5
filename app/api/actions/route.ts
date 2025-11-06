import { NextResponse } from 'next/server'
import { getAllActions, getActionsByCategory, createAction, getActionLogs } from '@/lib/db/queries/actions'
import type { CreateActionInput } from '@/lib/db/queries/actions'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    
    let actions = category ? getActionsByCategory(category) : getAllActions()
    
    // Attach activity logs to each action
    actions = actions.map(action => ({
      ...action,
      activityLog: getActionLogs(action.id)
    }))
    
    return NextResponse.json(actions)
  } catch (error) {
    console.error('Error fetching actions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch actions' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as CreateActionInput
    
    // Validate required fields
    if (!body.category || !body.title || !body.priority || !body.owner || !body.short_description || !body.follow_up_date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }
    
    const action = createAction(body)
    
    // Attach activity logs
    const actionWithLogs = {
      ...action,
      activityLog: getActionLogs(action.id)
    }
    
    return NextResponse.json(actionWithLogs, { status: 201 })
  } catch (error) {
    console.error('Error creating action:', error)
    return NextResponse.json(
      { error: 'Failed to create action' },
      { status: 500 }
    )
  }
}


