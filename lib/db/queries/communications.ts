import { getDatabase } from '../connection'
import type { Communication } from '../types'

/**
 * Get all communications
 */
export function getAllCommunications(): Communication[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM communications ORDER BY created_at DESC')
  return stmt.all() as Communication[]
}

/**
 * Get recent communications
 */
export function getRecentCommunications(limit: number = 10): Communication[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM communications ORDER BY created_at DESC LIMIT ?')
  return stmt.all(limit) as Communication[]
}

/**
 * Get communication by ID
 */
export function getCommunicationById(id: number): Communication | undefined {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM communications WHERE id = ?')
  return stmt.get(id) as Communication | undefined
}

/**
 * Create a new communication
 */
export function createCommunication(data: Omit<Communication, 'id' | 'created_at'>): Communication {
  const db = getDatabase()
  
  const stmt = db.prepare(`
    INSERT INTO communications (title, category, description, priority, posted_by)
    VALUES (?, ?, ?, ?, ?)
  `)
  
  const result = stmt.run(
    data.title,
    data.category,
    data.description,
    data.priority,
    data.posted_by
  )
  
  const id = result.lastInsertRowid as number
  return getCommunicationById(id)!
}

/**
 * Delete a communication
 */
export function deleteCommunication(id: number): void {
  const db = getDatabase()
  const stmt = db.prepare('DELETE FROM communications WHERE id = ?')
  stmt.run(id)
}


