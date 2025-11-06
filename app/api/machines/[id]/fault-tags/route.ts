import { NextResponse } from 'next/server'
import { getMachineFaultTags } from '@/lib/db/queries/machines'

/**
 * GET /api/machines/[id]/fault-tags
 * Get all fault tags for a machine
 */
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const machineId = parseInt(params.id)
    
    if (isNaN(machineId)) {
      return NextResponse.json(
        { error: 'Invalid machine ID' },
        { status: 400 }
      )
    }
    
    const faultTags = getMachineFaultTags(machineId)
    
    return NextResponse.json(faultTags)
  } catch (error) {
    console.error('Failed to fetch fault tags:', error)
    return NextResponse.json(
      { error: 'Failed to fetch fault tags' },
      { status: 500 }
    )
  }
}

