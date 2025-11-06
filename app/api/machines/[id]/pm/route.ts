import { NextResponse } from 'next/server'
import { getOrCreatePMTracking, updatePMTracking } from '@/lib/db/queries/machines'

/**
 * GET /api/machines/[id]/pm
 * Get PM tracking data for a machine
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
    
    const pmTracking = getOrCreatePMTracking(machineId)
    
    return NextResponse.json(pmTracking)
  } catch (error) {
    console.error('Failed to fetch PM tracking:', error)
    return NextResponse.json(
      { error: 'Failed to fetch PM tracking' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/machines/[id]/pm
 * Update PM tracking data for a machine
 */
export async function PUT(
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
    
    const data = await request.json()
    
    updatePMTracking(machineId, data)
    
    const updated = getOrCreatePMTracking(machineId)
    
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Failed to update PM tracking:', error)
    return NextResponse.json(
      { error: 'Failed to update PM tracking' },
      { status: 500 }
    )
  }
}

