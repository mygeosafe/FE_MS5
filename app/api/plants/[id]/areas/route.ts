import { NextResponse } from 'next/server'
import { getPlantAreasWithStatus } from '@/lib/db/queries/plants'
import { getDatabase } from '@/lib/db/connection'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const plantId = parseInt(params.id)
    
    if (isNaN(plantId)) {
      return NextResponse.json(
        { error: 'Invalid plant ID' },
        { status: 400 }
      )
    }
    
    const areas = getPlantAreasWithStatus(plantId)
    return NextResponse.json(areas)
  } catch (error) {
    console.error('Error fetching plant areas:', error)
    return NextResponse.json(
      { error: 'Failed to fetch plant areas' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/plants/[id]/areas
 * Create a new area for a plant
 */
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const plantId = parseInt(params.id)
    
    if (isNaN(plantId)) {
      return NextResponse.json(
        { error: 'Invalid plant ID' },
        { status: 400 }
      )
    }
    
    const { name } = await request.json()
    
    if (!name) {
      return NextResponse.json(
        { error: 'Area name is required' },
        { status: 400 }
      )
    }
    
    const db = getDatabase()
    
    // Get next display order
    const maxOrder = db.prepare(`
      SELECT MAX(display_order) as max_order FROM plant_areas WHERE plant_id = ?
    `).get(plantId) as { max_order: number | null } | undefined
    
    const displayOrder = (maxOrder?.max_order || 0) + 1
    
    // Create area
    const stmt = db.prepare(`
      INSERT INTO plant_areas (plant_id, name, display_order)
      VALUES (?, ?, ?)
    `)
    const result = stmt.run(plantId, name, displayOrder)
    
    return NextResponse.json({ 
      success: true, 
      areaId: result.lastInsertRowid 
    })
  } catch (error) {
    console.error('Failed to create area:', error)
    return NextResponse.json(
      { error: 'Failed to create area' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/plants/[id]/areas/[areaId]
 * Update an area (name or display order)
 */
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const plantId = parseInt(params.id)
    
    if (isNaN(plantId)) {
      return NextResponse.json(
        { error: 'Invalid plant ID' },
        { status: 400 }
      )
    }
    
    const { areaId, name, display_order } = await request.json()
    
    if (!areaId) {
      return NextResponse.json(
        { error: 'areaId is required' },
        { status: 400 }
      )
    }
    
    const db = getDatabase()
    
    if (name !== undefined && display_order !== undefined) {
      db.prepare(`
        UPDATE plant_areas 
        SET name = ?, display_order = ?
        WHERE id = ? AND plant_id = ?
      `).run(name, display_order, areaId, plantId)
    } else if (name !== undefined) {
      db.prepare(`
        UPDATE plant_areas 
        SET name = ?
        WHERE id = ? AND plant_id = ?
      `).run(name, areaId, plantId)
    } else if (display_order !== undefined) {
      db.prepare(`
        UPDATE plant_areas 
        SET display_order = ?
        WHERE id = ? AND plant_id = ?
      `).run(display_order, areaId, plantId)
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to update area:', error)
    return NextResponse.json(
      { error: 'Failed to update area' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/plants/[id]/areas
 * Delete an area
 */
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const plantId = parseInt(params.id)
    
    if (isNaN(plantId)) {
      return NextResponse.json(
        { error: 'Invalid plant ID' },
        { status: 400 }
      )
    }
    
    const { searchParams } = new URL(request.url)
    const areaId = searchParams.get('areaId')
    
    if (!areaId) {
      return NextResponse.json(
        { error: 'areaId query parameter is required' },
        { status: 400 }
      )
    }
    
    const db = getDatabase()
    db.prepare(`
      DELETE FROM plant_areas 
      WHERE id = ? AND plant_id = ?
    `).run(parseInt(areaId), plantId)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete area:', error)
    return NextResponse.json(
      { error: 'Failed to delete area' },
      { status: 500 }
    )
  }
}


