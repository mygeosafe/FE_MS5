import { NextResponse } from 'next/server'
import { addMachineToArea, getMachinesForArea } from '@/lib/db/queries/machines'
import { getDatabase } from '@/lib/db/connection'
import type { MachineConfig } from '@/lib/db/types'

/**
 * GET /api/areas/[areaId]/machines
 * Get all machines for an area
 */
export async function GET(
  request: Request,
  { params }: { params: { areaId: string } }
) {
  try {
    const areaId = parseInt(params.areaId)
    
    if (isNaN(areaId)) {
      return NextResponse.json(
        { error: 'Invalid area ID' },
        { status: 400 }
      )
    }
    
    const machines = getMachinesForArea(areaId)
    
    return NextResponse.json(machines)
  } catch (error) {
    console.error('Failed to fetch machines:', error)
    return NextResponse.json(
      { error: 'Failed to fetch machines' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/areas/[areaId]/machines
 * Add a new machine to an area
 */
export async function POST(
  request: Request,
  { params }: { params: { areaId: string } }
) {
  try {
    const areaId = parseInt(params.areaId)
    
    if (isNaN(areaId)) {
      return NextResponse.json(
        { error: 'Invalid area ID' },
        { status: 400 }
      )
    }
    
    const { machine_name, plc_id } = await request.json()
    
    if (!machine_name || !plc_id) {
      return NextResponse.json(
        { error: 'machine_name and plc_id are required' },
        { status: 400 }
      )
    }
    
    const db = getDatabase()
    
    // Create machine config first
    const stmt = db.prepare(`
      INSERT INTO machine_configs (machine_name, plc_id, enabled)
      VALUES (?, ?, 1)
    `)
    const result = stmt.run(machine_name, plc_id)
    const machineConfigId = result.lastInsertRowid as number
    
    // Add to area
    addMachineToArea(areaId, machineConfigId)
    
    return NextResponse.json({ 
      success: true, 
      machineConfigId 
    })
  } catch (error) {
    console.error('Failed to create machine:', error)
    return NextResponse.json(
      { error: 'Failed to create machine' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/areas/[areaId]/machines
 * Remove a machine from an area
 */
export async function DELETE(
  request: Request,
  { params }: { params: { areaId: string } }
) {
  try {
    const areaId = parseInt(params.areaId)
    
    if (isNaN(areaId)) {
      return NextResponse.json(
        { error: 'Invalid area ID' },
        { status: 400 }
      )
    }
    
    const { searchParams } = new URL(request.url)
    const machineId = searchParams.get('machineId')
    
    if (!machineId) {
      return NextResponse.json(
        { error: 'machineId query parameter is required' },
        { status: 400 }
      )
    }
    
    const db = getDatabase()
    db.prepare(`
      DELETE FROM area_machines 
      WHERE plant_area_id = ? AND machine_config_id = ?
    `).run(areaId, parseInt(machineId))
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to remove machine from area:', error)
    return NextResponse.json(
      { error: 'Failed to remove machine from area' },
      { status: 500 }
    )
  }
}

