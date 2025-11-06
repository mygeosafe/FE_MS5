import { NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db/connection'
import type { AppSettings } from '@/lib/db/types'

/**
 * GET /api/settings
 * Get all application settings
 */
export async function GET() {
  try {
    const db = getDatabase()
    const settings = db.prepare('SELECT * FROM app_settings').all() as AppSettings[]
    
    // Convert to key-value object for easier consumption
    const settingsObj: Record<string, string | null> = {}
    settings.forEach(s => {
      settingsObj[s.setting_key] = s.setting_value
    })
    
    return NextResponse.json(settingsObj)
  } catch (error) {
    console.error('Failed to fetch settings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/settings
 * Update a specific setting
 */
export async function PUT(request: Request) {
  try {
    const { key, value } = await request.json()
    
    if (!key) {
      return NextResponse.json(
        { error: 'Setting key is required' },
        { status: 400 }
      )
    }
    
    const db = getDatabase()
    
    // Upsert the setting
    db.prepare(`
      INSERT INTO app_settings (setting_key, setting_value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(setting_key) DO UPDATE SET
        setting_value = excluded.setting_value,
        updated_at = CURRENT_TIMESTAMP
    `).run(key, value)
    
    return NextResponse.json({ success: true, key, value })
  } catch (error) {
    console.error('Failed to update setting:', error)
    return NextResponse.json(
      { error: 'Failed to update setting' },
      { status: 500 }
    )
  }
}

