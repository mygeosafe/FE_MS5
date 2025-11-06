import { NextResponse } from 'next/server'
import { addMachineFaultTag, deleteMachineFaultTag } from '@/lib/db/queries/machines'
import { getDatabase } from '@/lib/db/connection'
import type { FaultTagUpload, Tag } from '@/lib/db/types'

/**
 * POST /api/machines/[id]/fault-tags/upload
 * Upload fault tags via CSV data
 */
export async function POST(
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
    
    const { faultTags, replaceExisting } = await request.json() as {
      faultTags: FaultTagUpload[]
      replaceExisting?: boolean
    }
    
    if (!Array.isArray(faultTags)) {
      return NextResponse.json(
        { error: 'faultTags must be an array' },
        { status: 400 }
      )
    }
    
    const db = getDatabase()
    
    // If replace existing, delete current fault tags
    if (replaceExisting) {
      const existing = db.prepare(`
        SELECT id FROM machine_fault_tags WHERE machine_config_id = ?
      `).all(machineId) as { id: number }[]
      
      existing.forEach(ft => deleteMachineFaultTag(ft.id))
    }
    
    // Add new fault tags
    const added: number[] = []
    let displayOrder = 0
    
    for (const ft of faultTags) {
      // Find tag by name
      const tag = db.prepare(`
        SELECT id FROM tags WHERE tag_name = ?
      `).get(ft.tag_name) as Tag | undefined
      
      if (!tag) {
        console.warn(`Tag not found: ${ft.tag_name}`)
        continue
      }
      
      const id = addMachineFaultTag({
        machine_config_id: machineId,
        fault_tag_id: tag.id,
        fault_description: ft.description,
        fault_category: ft.category,
        display_order: displayOrder++
      })
      
      added.push(id)
    }
    
    return NextResponse.json({ 
      success: true, 
      added: added.length,
      total: faultTags.length 
    })
  } catch (error) {
    console.error('Failed to upload fault tags:', error)
    return NextResponse.json(
      { error: 'Failed to upload fault tags' },
      { status: 500 }
    )
  }
}

