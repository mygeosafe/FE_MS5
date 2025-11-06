import { getDatabase } from '../connection'
import type { 
  MachineConfig, 
  MachineDisplayConfig, 
  PMTracking, 
  AreaMachines, 
  MachineFaultTag,
  MachineWithDetails,
  MachineRealtimeData,
  RealtimeData,
  Tag
} from '../types'

/**
 * Get machine display configuration by machine_config_id
 */
export function getMachineDisplayConfig(machineConfigId: number): MachineWithDetails | null {
  const db = getDatabase()
  
  const displayConfig = db.prepare(`
    SELECT * FROM machine_display_configs WHERE machine_config_id = ?
  `).get(machineConfigId) as MachineDisplayConfig | undefined
  
  if (!displayConfig) return null
  
  const machineConfig = db.prepare(`
    SELECT * FROM machine_configs WHERE id = ?
  `).get(machineConfigId) as MachineConfig | undefined
  
  if (!machineConfig) return null
  
  const pmTracking = db.prepare(`
    SELECT * FROM pm_tracking WHERE machine_config_id = ?
  `).get(machineConfigId) as PMTracking | undefined
  
  return {
    ...displayConfig,
    machine_config: machineConfig,
    pm_tracking: pmTracking || null
  }
}

/**
 * Get all machines for a specific area with display order
 */
export function getMachinesForArea(areaId: number): MachineWithDetails[] {
  const db = getDatabase()
  
  const areaMachines = db.prepare(`
    SELECT machine_config_id 
    FROM area_machines 
    WHERE plant_area_id = ? 
    ORDER BY display_order ASC
  `).all(areaId) as AreaMachines[]
  
  return areaMachines
    .map(am => getMachineDisplayConfig(am.machine_config_id))
    .filter(m => m !== null) as MachineWithDetails[]
}

/**
 * Create or update machine display configuration
 */
export function upsertMachineDisplayConfig(config: Partial<MachineDisplayConfig> & { machine_config_id: number }): number {
  const db = getDatabase()
  
  const existing = db.prepare(`
    SELECT id FROM machine_display_configs WHERE machine_config_id = ?
  `).get(config.machine_config_id) as { id: number } | undefined
  
  if (existing) {
    // Update existing
    const stmt = db.prepare(`
      UPDATE machine_display_configs 
      SET name = ?, 
          functional_location = ?,
          status_tag_id = ?,
          speed_tag_id = ?,
          planned_tag_id = ?,
          planned_expression = ?,
          total_count_tag_id = ?,
          ideal_cycle_time = ?,
          quality_tag_id = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE machine_config_id = ?
    `)
    stmt.run(
      config.name || '',
      config.functional_location || null,
      config.status_tag_id || null,
      config.speed_tag_id || null,
      config.planned_tag_id || null,
      config.planned_expression || null,
      config.total_count_tag_id || null,
      config.ideal_cycle_time || null,
      config.quality_tag_id || null,
      config.machine_config_id
    )
    return existing.id
  } else {
    // Insert new
    const stmt = db.prepare(`
      INSERT INTO machine_display_configs (
        machine_config_id, name, functional_location, status_tag_id, 
        speed_tag_id, planned_tag_id, planned_expression, 
        total_count_tag_id, ideal_cycle_time, quality_tag_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const result = stmt.run(
      config.machine_config_id,
      config.name || '',
      config.functional_location || null,
      config.status_tag_id || null,
      config.speed_tag_id || null,
      config.planned_tag_id || null,
      config.planned_expression || null,
      config.total_count_tag_id || null,
      config.ideal_cycle_time || null,
      config.quality_tag_id || null
    )
    return result.lastInsertRowid as number
  }
}

/**
 * Add a machine to an area
 */
export function addMachineToArea(areaId: number, machineConfigId: number, displayOrder?: number): number {
  const db = getDatabase()
  
  // Get the next display order if not provided
  if (displayOrder === undefined) {
    const maxOrder = db.prepare(`
      SELECT MAX(display_order) as max_order FROM area_machines WHERE plant_area_id = ?
    `).get(areaId) as { max_order: number | null } | undefined
    
    displayOrder = (maxOrder?.max_order || 0) + 1
  }
  
  const stmt = db.prepare(`
    INSERT INTO area_machines (plant_area_id, machine_config_id, display_order)
    VALUES (?, ?, ?)
  `)
  const result = stmt.run(areaId, machineConfigId, displayOrder)
  return result.lastInsertRowid as number
}

/**
 * Remove a machine from an area
 */
export function removeMachineFromArea(areaId: number, machineConfigId: number): void {
  const db = getDatabase()
  db.prepare(`
    DELETE FROM area_machines 
    WHERE plant_area_id = ? AND machine_config_id = ?
  `).run(areaId, machineConfigId)
}

/**
 * Update machine display order within an area
 */
export function updateMachineDisplayOrder(areaId: number, machineConfigId: number, newOrder: number): void {
  const db = getDatabase()
  db.prepare(`
    UPDATE area_machines 
    SET display_order = ? 
    WHERE plant_area_id = ? AND machine_config_id = ?
  `).run(newOrder, areaId, machineConfigId)
}

/**
 * Delete a machine configuration completely
 */
export function deleteMachineConfig(machineConfigId: number): void {
  const db = getDatabase()
  // Cascade deletes will handle related records
  db.prepare(`DELETE FROM machine_configs WHERE id = ?`).run(machineConfigId)
}

/**
 * Get or create PM tracking for a machine
 */
export function getOrCreatePMTracking(machineConfigId: number): PMTracking {
  const db = getDatabase()
  
  let tracking = db.prepare(`
    SELECT * FROM pm_tracking WHERE machine_config_id = ?
  `).get(machineConfigId) as PMTracking | undefined
  
  if (!tracking) {
    // Create default PM tracking
    const stmt = db.prepare(`
      INSERT INTO pm_tracking (machine_config_id, maintenance_interval_days)
      VALUES (?, 7)
    `)
    stmt.run(machineConfigId)
    
    tracking = db.prepare(`
      SELECT * FROM pm_tracking WHERE machine_config_id = ?
    `).get(machineConfigId) as PMTracking
  }
  
  return tracking
}

/**
 * Update PM tracking
 */
export function updatePMTracking(machineConfigId: number, data: {
  last_maintenance_date?: string
  maintenance_interval_days?: number
}): void {
  const db = getDatabase()
  
  // Ensure PM tracking exists
  getOrCreatePMTracking(machineConfigId)
  
  // Calculate next scheduled date if we have last maintenance and interval
  const tracking = db.prepare(`
    SELECT * FROM pm_tracking WHERE machine_config_id = ?
  `).get(machineConfigId) as PMTracking
  
  const lastDate = data.last_maintenance_date || tracking.last_maintenance_date
  const interval = data.maintenance_interval_days || tracking.maintenance_interval_days
  
  let nextScheduled = tracking.next_scheduled_date
  if (lastDate && interval) {
    const last = new Date(lastDate)
    last.setDate(last.getDate() + interval)
    nextScheduled = last.toISOString().split('T')[0]
  }
  
  db.prepare(`
    UPDATE pm_tracking 
    SET last_maintenance_date = ?,
        maintenance_interval_days = ?,
        next_scheduled_date = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE machine_config_id = ?
  `).run(
    data.last_maintenance_date || tracking.last_maintenance_date,
    data.maintenance_interval_days || tracking.maintenance_interval_days,
    nextScheduled,
    machineConfigId
  )
}

/**
 * Get fault tags for a machine
 */
export function getMachineFaultTags(machineConfigId: number): MachineFaultTag[] {
  const db = getDatabase()
  return db.prepare(`
    SELECT * FROM machine_fault_tags 
    WHERE machine_config_id = ? 
    ORDER BY display_order ASC
  `).all(machineConfigId) as MachineFaultTag[]
}

/**
 * Add a fault tag to a machine
 */
export function addMachineFaultTag(data: {
  machine_config_id: number
  fault_tag_id: number
  fault_description: string | null
  fault_category: 'internal' | 'utilities' | 'operations' | 'upstream' | 'downstream'
  display_order?: number
}): number {
  const db = getDatabase()
  
  const displayOrder = data.display_order || 999
  
  const stmt = db.prepare(`
    INSERT INTO machine_fault_tags (
      machine_config_id, fault_tag_id, fault_description, 
      fault_category, display_order
    ) VALUES (?, ?, ?, ?, ?)
  `)
  const result = stmt.run(
    data.machine_config_id,
    data.fault_tag_id,
    data.fault_description,
    data.fault_category,
    displayOrder
  )
  return result.lastInsertRowid as number
}

/**
 * Delete a fault tag from a machine
 */
export function deleteMachineFaultTag(faultTagId: number): void {
  const db = getDatabase()
  db.prepare(`DELETE FROM machine_fault_tags WHERE id = ?`).run(faultTagId)
}

/**
 * Get current fault description based on active fault tags
 */
export function getCurrentFaultDescription(machineConfigId: number): string | null {
  const db = getDatabase()
  
  // Get machine's fault tags
  const faultTags = getMachineFaultTags(machineConfigId)
  
  if (faultTags.length === 0) return null
  
  // Check each fault tag's realtime value
  for (const faultTag of faultTags) {
    const realtimeData = db.prepare(`
      SELECT value FROM realtime_data WHERE tag_id = ?
    `).get(faultTag.fault_tag_id) as RealtimeData | undefined
    
    if (realtimeData) {
      const value = parseInt(realtimeData.value)
      // If fault tag is active (value > 0 or true)
      if (value > 0) {
        return faultTag.fault_description || 'Unknown Fault'
      }
    }
  }
  
  return null
}

/**
 * Calculate real-time machine metrics
 */
export function calculateMachineMetrics(machineConfigId: number): MachineRealtimeData | null {
  const db = getDatabase()
  
  const displayConfig = getMachineDisplayConfig(machineConfigId)
  if (!displayConfig) return null
  
  // Get status
  let status: 'running' | 'stopped' | 'fault' = 'stopped'
  if (displayConfig.status_tag_id) {
    const statusData = db.prepare(`
      SELECT value FROM realtime_data WHERE tag_id = ?
    `).get(displayConfig.status_tag_id) as RealtimeData | undefined
    
    if (statusData) {
      const value = parseInt(statusData.value)
      if (value === 1) status = 'running'
      else if (value >= 2) status = 'fault'
      else status = 'stopped'
    }
  }
  
  // Get production rate from speed tag
  let production = 0
  if (displayConfig.speed_tag_id) {
    const speedData = db.prepare(`
      SELECT value FROM realtime_data WHERE tag_id = ?
    `).get(displayConfig.speed_tag_id) as RealtimeData | undefined
    
    if (speedData) {
      production = parseFloat(speedData.value) || 0
    }
  }
  
  // Get quality score
  let quality = 100 // Default to 100%
  if (displayConfig.quality_tag_id) {
    const qualityData = db.prepare(`
      SELECT value FROM realtime_data WHERE tag_id = ?
    `).get(displayConfig.quality_tag_id) as RealtimeData | undefined
    
    if (qualityData) {
      quality = parseFloat(qualityData.value) || 100
    }
  }
  
  // Get planned status
  let isPlanned = true // Default to planned
  if (displayConfig.planned_tag_id && displayConfig.planned_expression) {
    // Will be evaluated by expression parser
    isPlanned = evaluatePlannedExpression(displayConfig.planned_tag_id, displayConfig.planned_expression)
  }
  
  // Get time-based metrics from machine_statistics (most recent)
  const stats = db.prepare(`
    SELECT 
      total_runtime_seconds,
      total_downtime_seconds,
      availability_percent,
      analysis_period_start,
      analysis_period_end
    FROM machine_statistics 
    WHERE machine_config_id = ? 
    ORDER BY analysis_period_end DESC 
    LIMIT 1
  `).get(machineConfigId) as any
  
  let efficiency = 0
  let downtime = 0
  let oee = 0
  
  if (stats && isPlanned) {
    const totalPlannedSeconds = stats.total_runtime_seconds + stats.total_downtime_seconds
    const totalPlannedHours = totalPlannedSeconds / 3600
    
    // Efficiency = (Time Running / Time Planned) * 100
    efficiency = totalPlannedHours > 0 
      ? (stats.total_runtime_seconds / 3600 / totalPlannedHours) * 100 
      : 0
    
    // Downtime = Time Planned - Time Running (in hours)
    downtime = stats.total_downtime_seconds / 3600
    
    // OEE calculation
    if (displayConfig.total_count_tag_id && displayConfig.ideal_cycle_time) {
      const totalCountData = db.prepare(`
        SELECT value FROM realtime_data WHERE tag_id = ?
      `).get(displayConfig.total_count_tag_id) as RealtimeData | undefined
      
      if (totalCountData && stats.total_runtime_seconds > 0) {
        const totalCount = parseFloat(totalCountData.value) || 0
        // OEE = (Total Count × Ideal Cycle Time) / Run Time
        oee = (totalCount * displayConfig.ideal_cycle_time) / stats.total_runtime_seconds * 100
        oee = Math.min(100, Math.max(0, oee)) // Clamp between 0-100
      }
    }
  }
  
  // Get PM dates
  const pmTracking = displayConfig.pm_tracking
  const lastMaintenance = pmTracking?.last_maintenance_date 
    ? formatDateRelative(pmTracking.last_maintenance_date)
    : null
  const nextMaintenance = pmTracking?.next_scheduled_date
    ? formatDateRelative(pmTracking.next_scheduled_date, true)
    : null
  
  // Get fault description
  const faultDescription = getCurrentFaultDescription(machineConfigId)
  
  return {
    machineId: machineConfigId,
    status,
    efficiency: Math.round(efficiency * 10) / 10,
    downtime: Math.round(downtime * 10) / 10,
    oee: Math.round(oee * 10) / 10,
    production: Math.round(production),
    quality: Math.round(quality * 10) / 10,
    lastMaintenance,
    nextMaintenance,
    faultDescription,
    timestamp: new Date().toISOString()
  }
}

/**
 * Evaluate planned tag expression
 * Simple parser for expressions like: "IF Tag_001 NEQ 46 THEN True"
 */
function evaluatePlannedExpression(plannedTagId: number, expression: string): boolean {
  const db = getDatabase()
  
  // Get current tag value
  const tagData = db.prepare(`
    SELECT value FROM realtime_data WHERE tag_id = ?
  `).get(plannedTagId) as RealtimeData | undefined
  
  if (!tagData) return true // Default to planned if no data
  
  const tagValue = parseFloat(tagData.value)
  
  // Parse expression - simple implementation
  // Format: "IF Tag_XXX OPERATOR VALUE THEN RESULT"
  const match = expression.match(/IF\s+\w+\s+(EQU|NEQ|GT|LT|GTE|LTE)\s+([\d.]+(?:\s+OR\s+[\d.]+)*)\s+THEN\s+(True|False)/i)
  
  if (!match) return true // Default to planned if can't parse
  
  const operator = match[1].toUpperCase()
  const valuesStr = match[2]
  const result = match[3].toLowerCase() === 'true'
  
  // Parse multiple values (e.g., "2 OR 4")
  const values = valuesStr.split(/\s+OR\s+/i).map(v => parseFloat(v.trim()))
  
  let condition = false
  for (const value of values) {
    switch (operator) {
      case 'EQU':
        if (tagValue === value) condition = true
        break
      case 'NEQ':
        if (tagValue !== value) condition = true
        break
      case 'GT':
        if (tagValue > value) condition = true
        break
      case 'LT':
        if (tagValue < value) condition = true
        break
      case 'GTE':
        if (tagValue >= value) condition = true
        break
      case 'LTE':
        if (tagValue <= value) condition = true
        break
    }
    if (condition) break // Short circuit on OR
  }
  
  return condition ? result : !result
}

/**
 * Format date relative to now (e.g., "2 days ago" or "In 3 days")
 */
function formatDateRelative(dateStr: string, future: boolean = false): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24))
  
  if (future) {
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Tomorrow'
    if (diffDays < 0) return 'Overdue'
    return `In ${diffDays} days`
  } else {
    const absDays = Math.abs(diffDays)
    if (absDays === 0) return 'Today'
    if (absDays === 1) return '1 day ago'
    return `${absDays} days ago`
  }
}

/**
 * Get all available tags for dropdown selection
 */
export function getAllTags(): Tag[] {
  const db = getDatabase()
  return db.prepare(`
    SELECT * FROM tags ORDER BY tag_name ASC
  `).all() as Tag[]
}

