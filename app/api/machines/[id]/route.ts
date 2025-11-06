import { NextResponse } from 'next/server'
import { 
  getMachineDisplayConfig, 
  upsertMachineDisplayConfig,
  deleteMachineConfig 
} from '@/lib/db/queries/machines'

/**
 * GET /api/machines/[id]
 * Get machine configuration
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
    
    const machine = getMachineDisplayConfig(machineId)
    
    if (!machine) {
      return NextResponse.json(
        { error: 'Machine not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(machine)
  } catch (error) {
    console.error('Failed to fetch machine:', error)
    return NextResponse.json(
      { error: 'Failed to fetch machine' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/machines/[id]
 * Update machine configuration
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
    
    // Update machine display config
    upsertMachineDisplayConfig({
      machine_config_id: machineId,
      ...data
    })
    
    const updated = getMachineDisplayConfig(machineId)
    
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Failed to update machine:', error)
    return NextResponse.json(
      { error: 'Failed to update machine' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/machines/[id]
 * Delete machine configuration
 */
export async function DELETE(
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
    
    deleteMachineConfig(machineId)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete machine:', error)
    return NextResponse.json(
      { error: 'Failed to delete machine' },
      { status: 500 }
    )
  }
}

