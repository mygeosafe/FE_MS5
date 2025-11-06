import { getDatabase, runMigration, tableExists } from './connection'
import fs from 'fs'
import path from 'path'

export function runMigrations() {
  console.log('🔄 Running database migrations...')

  try {
    const db = getDatabase()

    // Get all migration files
    const migrationsDir = path.join(process.cwd(), 'lib', 'db', 'migrations')
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort()

    // Run each migration
    migrationFiles.forEach(file => {
      console.log(`\n📄 Running migration: ${file}`)
      const migrationPath = path.join(migrationsDir, file)
      const migrationSQL = fs.readFileSync(migrationPath, 'utf-8')
      runMigration(migrationSQL)
      console.log(`  ✅ ${file} completed`)
    })

    console.log('\n✅ All migrations completed successfully')

    // Verify tables were created
    const newTables = [
      'plants', 'plant_areas', 'actions', 'action_logs', 
      'health_safety_incidents', 'health_safety_campaigns', 
      'communications', 'manual_metrics',
      'app_settings', 'pm_tracking', 'area_machines', 'machine_display_configs'
    ]
    
    console.log('\n📊 Verifying tables:')
    newTables.forEach(tableName => {
      if (tableExists(tableName)) {
        console.log(`  ✓ ${tableName}`)
      } else {
        console.log(`  ✗ ${tableName} (NOT FOUND)`)
      }
    })

    return true
  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations()
  process.exit(0)
}


