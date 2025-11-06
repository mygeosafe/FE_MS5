import { NextResponse } from 'next/server'
import { updateActionsPriorityOrder } from '@/lib/db/queries/actions'

export async function PUT(request: Request) {
  try {
    const { orderedActionIds } = await request.json() as { orderedActionIds: number[] }
    
    if (!Array.isArray(orderedActionIds)) {
      return NextResponse.json(
        { error: 'orderedActionIds must be an array' },
        { status: 400 }
      )
    }
    
    updateActionsPriorityOrder(orderedActionIds)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating priority order:', error)
    return NextResponse.json(
      { error: 'Failed to update priority order' },
      { status: 500 }
    )
  }
}


