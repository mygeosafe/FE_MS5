import { NextResponse } from 'next/server'
import { updateActionStatus, getActionLogs } from '@/lib/db/queries/actions'
import type { UpdateActionStatusInput } from '@/lib/db/queries/actions'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const actionId = parseInt(params.id)
    
    if (isNaN(actionId)) {
      return NextResponse.json(
        { error: 'Invalid action ID' },
        { status: 400 }
      )
    }
    
    const input = await request.json() as UpdateActionStatusInput
    
    // Validate required fields
    if (!input.actionType || !input.author) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }
    
    const action = updateActionStatus(actionId, input)
    
    const actionWithLogs = {
      ...action,
      activityLog: getActionLogs(action.id)
    }
    
    return NextResponse.json(actionWithLogs)
  } catch (error: any) {
    console.error('Error updating action status:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update action status' },
      { status: 500 }
    )
  }
}


