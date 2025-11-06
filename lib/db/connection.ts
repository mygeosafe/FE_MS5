import Database from 'better-sqlite3'

let db: Database.Database | null = null

export function getDatabase(): Database.Database {
  if (db) {
    return db
  }

  // Get database path from environment variable or use default
  const dbPath = process.env.DB_PATH || '/Users/tomcotham/TagData_Scanner-1/plc_data.db'

  try {
    db = new Database(dbPath, {
      readonly: false,
      fileMustExist: true,
    })

    // Enable foreign keys
    db.pragma('foreign_keys = ON')

    // Set busy timeout to handle concurrent access
    db.pragma('busy_timeout = 5000')

    console.log(`✅ Connected to database at: ${dbPath}`)
    
    return db
  } catch (error) {
    console.error(`❌ Failed to connect to database at: ${dbPath}`)
    console.error(error)
    throw new Error(`Database connection failed: ${error}`)
  }
}

export function closeDatabase(): void {
  if (db) {
    db.close()
    db = null
    console.log('Database connection closed')
  }
}

// Utility function to run migrations
export function runMigration(sql: string): void {
  const database = getDatabase()
  database.exec(sql)
}

// Helper function to check if a table exists
export function tableExists(tableName: string): boolean {
  const database = getDatabase()
  const result = database
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name=?"
    )
    .get(tableName)
  return !!result
}


