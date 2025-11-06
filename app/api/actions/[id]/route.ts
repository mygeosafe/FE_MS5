import { NextResponse } from 'next/server'
import { getActionById, updateAction, deleteAction, getActionLogs } from '@/lib/db/queries/actions'
import type { Action } from '@/lib/db/types'

export async function GET(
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
    
    const action = getActionById(actionId)
    
    if (!action) {
      return NextResponse.json(
        { error: 'Action not found' },
        { status: 404 }
      )
    }
    
    const actionWithLogs = {
      ...action,
      activityLog: getActionLogs(action.id)
    }
    
    return NextResponse.json(actionWithLogs)
  } catch (error) {
    console.error('Error fetching action:', error)
    return NextResponse.json(
      { error: 'Failed to fetch action' },
      { status: 500 }
    )
  }
}

export async function PUT(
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
    
    const updates = await request.json() as Partial<Action>
    const action = updateAction(actionId, updates)
    
    const actionWithLogs = {
      ...action,
      activityLog: getActionLogs(action.id)
    }
    
    return NextResponse.json(actionWithLogs)
  } catch (error) {
    console.error('Error updating action:', error)
    return NextResponse.json(
      { error: 'Failed to update action' },
      { status: 500 }
    )
  }
}

export async function DELETE(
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
    
    deleteAction(actionId)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting action:', error)
    return NextResponse.json(
      { error: 'Failed to delete action' },
      { status: 500 }
    )
  }
}


