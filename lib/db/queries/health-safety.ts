import { getDatabase } from '../connection'
import type { HealthSafetyIncident, HealthSafetyCampaign } from '../types'

/**
 * Get all health & safety incidents
 */
export function getAllIncidents(): HealthSafetyIncident[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM health_safety_incidents ORDER BY incident_date DESC')
  return stmt.all() as HealthSafetyIncident[]
}

/**
 * Get recent incidents (last N days)
 */
export function getRecentIncidents(daysBack: number = 180): HealthSafetyIncident[] {
  const db = getDatabase()
  
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - daysBack)
  const cutoffDateStr = cutoffDate.toISOString().split('T')[0]
  
  const stmt = db.prepare(`
    SELECT * FROM health_safety_incidents 
    WHERE incident_date >= ?
    ORDER BY incident_date DESC
  `)
  
  return stmt.all(cutoffDateStr) as HealthSafetyIncident[]
}

/**
 * Create a new incident
 */
export function createIncident(data: Omit<HealthSafetyIncident, 'id' | 'created_at'>): HealthSafetyIncident {
  const db = getDatabase()
  
  const stmt = db.prepare(`
    INSERT INTO health_safety_incidents (title, severity, area, status, incident_date)
    VALUES (?, ?, ?, ?, ?)
  `)
  
  const result = stmt.run(
    data.title,
    data.severity,
    data.area,
    data.status,
    data.incident_date
  )
  
  const id = result.lastInsertRowid as number
  return db.prepare('SELECT * FROM health_safety_incidents WHERE id = ?').get(id) as HealthSafetyIncident
}

/**
 * Get all active campaigns
 */
export function getActiveCampaigns(): HealthSafetyCampaign[] {
  const db = getDatabase()
  
  const today = new Date().toISOString().split('T')[0]
  
  const stmt = db.prepare(`
    SELECT * FROM health_safety_campaigns 
    WHERE end_date >= ?
    ORDER BY start_date DESC
  `)
  
  return stmt.all(today) as HealthSafetyCampaign[]
}

/**
 * Get all campaigns
 */
export function getAllCampaigns(): HealthSafetyCampaign[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM health_safety_campaigns ORDER BY start_date DESC')
  return stmt.all() as HealthSafetyCampaign[]
}

/**
 * Create a new campaign
 */
export function createCampaign(data: Omit<HealthSafetyCampaign, 'id' | 'created_at'>): HealthSafetyCampaign {
  const db = getDatabase()
  
  const stmt = db.prepare(`
    INSERT INTO health_safety_campaigns (title, description, start_date, end_date, progress)
    VALUES (?, ?, ?, ?, ?)
  `)
  
  const result = stmt.run(
    data.title,
    data.description,
    data.start_date,
    data.end_date,
    data.progress
  )
  
  const id = result.lastInsertRowid as number
  return db.prepare('SELECT * FROM health_safety_campaigns WHERE id = ?').get(id) as HealthSafetyCampaign
}

/**
 * Update campaign progress
 */
export function updateCampaignProgress(id: number, progress: number): void {
  const db = getDatabase()
  const stmt = db.prepare('UPDATE health_safety_campaigns SET progress = ? WHERE id = ?')
  stmt.run(progress, id)
}

/**
 * Calculate safety metrics
 */
export function getSafetyMetrics() {
  const db = getDatabase()
  
  // Days since last incident
  const lastIncident = db.prepare(`
    SELECT incident_date FROM health_safety_incidents 
    WHERE status = 'resolved'
    ORDER BY incident_date DESC 
    LIMIT 1
  `).get() as { incident_date: string } | undefined
  
  let daysSinceLastIncident = 0
  if (lastIncident) {
    const lastDate = new Date(lastIncident.incident_date)
    const today = new Date()
    daysSinceLastIncident = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))
  }
  
  // Count active campaigns
  const activeCampaignCount = db.prepare(`
    SELECT COUNT(*) as count FROM health_safety_campaigns 
    WHERE end_date >= date('now')
  `).get() as { count: number }
  
  // Safety compliance (placeholder - could calculate based on checklist completion)
  const safetyComplianceRate = 98.5
  
  // PPE compliance (placeholder)
  const ppeComplianceRate = 100
  
  return {
    daysSinceLastIncident,
    safetyComplianceRate,
    activeCampaignCount: activeCampaignCount.count,
    ppeComplianceRate
  }
}


