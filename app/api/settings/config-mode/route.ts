import { NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db/connection'

/**
 * POST /api/settings/config-mode
 * Toggle config mode on/off
 */
export async function POST(request: Request) {
  try {
    const { enabled } = await request.json()
    
    const db = getDatabase()
    
    const value = enabled ? 'true' : 'false'
    
    // Update config mode setting
    db.prepare(`
      INSERT INTO app_settings (setting_key, setting_value, updated_at)
      VALUES ('config_mode', ?, CURRENT_TIMESTAMP)
      ON CONFLICT(setting_key) DO UPDATE SET
        setting_value = excluded.setting_value,
        updated_at = CURRENT_TIMESTAMP
    `).run(value)
    
    return NextResponse.json({ success: true, configMode: enabled })
  } catch (error) {
    console.error('Failed to toggle config mode:', error)
    return NextResponse.json(
      { error: 'Failed to toggle config mode' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/settings/config-mode
 * Get current config mode state
 */
export async function GET() {
  try {
    const db = getDatabase()
    
    const setting = db.prepare(`
      SELECT setting_value FROM app_settings WHERE setting_key = 'config_mode'
    `).get() as { setting_value: string } | undefined
    
    const configMode = setting?.setting_value === 'true'
    
    return NextResponse.json({ configMode })
  } catch (error) {
    console.error('Failed to get config mode:', error)
    return NextResponse.json(
      { error: 'Failed to get config mode' },
      { status: 500 }
    )
  }
}

