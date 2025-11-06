import { getDatabase } from '../connection'
import type { MaintenanceRecord, ManualMetric, SuggestedAction, DowntimeBreakdown } from '../types'

/**
 * Get downtime for a plant (in minutes)
 */
export function getPlantDowntime(functionalLocationPrefix: string, hoursBack: number = 24): number {
  const db = getDatabase()
  
  const cutoffDateTime = new Date()
  cutoffDateTime.setHours(cutoffDateTime.getHours() - hoursBack)
  const cutoffDateTimeStr = cutoffDateTime.toISOString().slice(0, 19).replace('T', ' ')
  
  const stmt = db.prepare(`
    SELECT COALESCE(SUM(breakdown_duration), 0) as total_downtime
    FROM maintenance_records
    WHERE functional_location LIKE '%' || ? || '%'
    AND datetime(
      substr(date, 7, 4) || '-' || substr(date, 4, 2) || '-' || substr(date, 1, 2) || ' ' || time_start
    ) >= datetime(?)
  `)
  
  const result = stmt.get(functionalLocationPrefix, cutoffDateTimeStr) as { total_downtime: number }
  // breakdown_duration is in hours, convert to minutes
  return (result.total_downtime || 0) * 60
}

/**
 * Get downtime breakdown details for a plant
 */
export function getDowntimeBreakdown(functionalLocationPrefix: string, hoursBack: number = 24): DowntimeBreakdown[] {
  const db = getDatabase()
  
  const cutoffDateTime = new Date()
  cutoffDateTime.setHours(cutoffDateTime.getHours() - hoursBack)
  const cutoffDateTimeStr = cutoffDateTime.toISOString().slice(0, 19).replace('T', ' ')
  
  const stmt = db.prepare(`
    SELECT 
      equipment,
      order_header as issue,
      breakdown_duration as duration,
      time_start as time,
      work_order,
      engineer
    FROM maintenance_records
    WHERE functional_location LIKE '%' || ? || '%'
    AND datetime(
      substr(date, 7, 4) || '-' || substr(date, 4, 2) || '-' || substr(date, 1, 2) || ' ' || time_start
    ) >= datetime(?)
    AND breakdown_duration > 0
    ORDER BY date DESC, time_start DESC
  `)
  
  const results = stmt.all(functionalLocationPrefix, cutoffDateTimeStr) as any[]
  
  return results.map(r => ({
    equipment: r.equipment || 'Unknown',
    issue: r.issue || 'No description',
    duration: (r.duration || 0) * 60, // Convert hours to minutes
    time: r.time || '',
    work_order: r.work_order || '',
    engineer: r.engineer || 'Unassigned'
  }))
}

/**
 * Count ZM03 maintenance requests (RB Reactive Breakd OR RR Reactive Runnin)
 */
export function countZM03s(hoursBack: number = 24): number {
  const db = getDatabase()
  
  const cutoffDateTime = new Date()
  cutoffDateTime.setHours(cutoffDateTime.getHours() - hoursBack)
  const cutoffDateTimeStr = cutoffDateTime.toISOString().slice(0, 19).replace('T', ' ')
  
  const stmt = db.prepare(`
    SELECT COUNT(*) as count
    FROM maintenance_records
    WHERE (pm_activity LIKE '%RB Reactive Breakd%' OR pm_activity LIKE '%RR Reactive Runnin%')
    AND datetime(
      substr(date, 7, 4) || '-' || substr(date, 4, 2) || '-' || substr(date, 1, 2) || ' ' || time_start
    ) >= datetime(?)
  `)
  
  const result = stmt.get(cutoffDateTimeStr) as { count: number }
  return result.count || 0
}

/**
 * Get suggested actions from recent maintenance records
 */
export function getSuggestedActions(hoursBack: number = 24): SuggestedAction[] {
  const db = getDatabase()
  
  const cutoffDateTime = new Date()
  cutoffDateTime.setHours(cutoffDateTime.getHours() - hoursBack)
  const cutoffDateTimeStr = cutoffDateTime.toISOString().slice(0, 19).replace('T', ' ')
  
  const stmt = db.prepare(`
    SELECT 
      id,
      pm_activity as eventType,
      order_header as description,
      substr(date, 7, 4) || '-' || substr(date, 4, 2) || '-' || substr(date, 1, 2) || ' ' || time_start as timestamp,
      breakdown_duration as duration,
      equipment as affectedLine,
      work_order,
      engineer
    FROM maintenance_records
    WHERE (pm_activity LIKE '%RB Reactive Breakd%' OR pm_activity LIKE '%RR Reactive Runnin%')
    AND datetime(
      substr(date, 7, 4) || '-' || substr(date, 4, 2) || '-' || substr(date, 1, 2) || ' ' || time_start
    ) >= datetime(?)
    ORDER BY date DESC, time_start DESC
  `)
  
  const results = stmt.all(cutoffDateTimeStr) as any[]
  
  return results.map(r => ({
    id: r.id,
    eventType: r.eventType || 'Unplanned Downtime',
    description: r.description || 'No description available',
    timestamp: r.timestamp,
    duration: (r.duration || 0) * 60, // Convert hours to minutes
    affectedLine: r.affectedLine || 'Unknown',
    work_order: r.work_order || '',
    engineer: r.engineer || 'Unassigned'
  }))
}

/**
 * Get manual metrics for a specific date
 */
export function getManualMetrics(date?: string): ManualMetric | undefined {
  const db = getDatabase()
  
  const targetDate = date || new Date().toISOString().split('T')[0]
  
  const stmt = db.prepare(`
    SELECT * FROM manual_metrics WHERE metric_date = ?
  `)
  
  return stmt.get(targetDate) as ManualMetric | undefined
}

/**
 * Get latest manual metrics
 */
export function getLatestManualMetrics(): ManualMetric | undefined {
  const db = getDatabase()
  
  const stmt = db.prepare(`
    SELECT * FROM manual_metrics ORDER BY metric_date DESC LIMIT 1
  `)
  
  return stmt.get() as ManualMetric | undefined
}

/**
 * Upsert manual metrics
 */
export function upsertManualMetrics(data: {
  metric_date: string
  bread_plant_damage_percent?: number
  crumpet_plant_damage_percent?: number
  zm01_count?: number
  zm02_count?: number
  zm02_compliance_percent?: number
}): ManualMetric {
  const db = getDatabase()
  
  const stmt = db.prepare(`
    INSERT INTO manual_metrics (
      metric_date,
      bread_plant_damage_percent,
      crumpet_plant_damage_percent,
      zm01_count,
      zm02_count,
      zm02_compliance_percent
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(metric_date) DO UPDATE SET
      bread_plant_damage_percent = COALESCE(excluded.bread_plant_damage_percent, bread_plant_damage_percent),
      crumpet_plant_damage_percent = COALESCE(excluded.crumpet_plant_damage_percent, crumpet_plant_damage_percent),
      zm01_count = COALESCE(excluded.zm01_count, zm01_count),
      zm02_count = COALESCE(excluded.zm02_count, zm02_count),
      zm02_compliance_percent = COALESCE(excluded.zm02_compliance_percent, zm02_compliance_percent)
  `)
  
  stmt.run(
    data.metric_date,
    data.bread_plant_damage_percent ?? null,
    data.crumpet_plant_damage_percent ?? null,
    data.zm01_count ?? null,
    data.zm02_count ?? null,
    data.zm02_compliance_percent ?? null
  )
  
  return getManualMetrics(data.metric_date)!
}

/**
 * Get downtime for multiple days
 */
export function getDowntimeHistory(functionalLocationPrefix: string, daysBack: number = 7): { date: string; downtime: number }[] {
  const db = getDatabase()
  
  const results: { date: string; downtime: number }[] = []
  
  for (let i = daysBack - 1; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]
    
    const stmt = db.prepare(`
      SELECT COALESCE(SUM(breakdown_duration), 0) as total_downtime
      FROM maintenance_records
      WHERE functional_location LIKE '%' || ? || '%'
      AND date = ?
    `)
    
    const result = stmt.get(functionalLocationPrefix, dateStr) as { total_downtime: number }
    results.push({
      date: dateStr,
      downtime: (result.total_downtime || 0) * 60 // Convert hours to minutes
    })
  }
  
  return results
}

