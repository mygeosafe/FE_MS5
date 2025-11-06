import { getDatabase } from '../connection'
import type { Plant, PlantArea, PlantWithEfficiency, PlantAreaWithStatus } from '../types'

/**
 * Get all plants
 */
export function getAllPlants(): Plant[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM plants ORDER BY id')
  return stmt.all() as Plant[]
}

/**
 * Get plant by ID
 */
export function getPlantById(id: number): Plant | undefined {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM plants WHERE id = ?')
  return stmt.get(id) as Plant | undefined
}

/**
 * Get plant areas for a specific plant
 */
export function getPlantAreas(plantId: number): PlantArea[] {
  const db = getDatabase()
  const stmt = db.prepare(`
    SELECT * FROM plant_areas 
    WHERE plant_id = ? 
    ORDER BY display_order
  `)
  return stmt.all(plantId) as PlantArea[]
}

/**
 * Calculate plant downtime from maintenance records (last 24 hours) in minutes
 */
export function calculatePlantDowntime(functionalLocationPrefix: string, hoursBack: number = 24): number {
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
 * Get plant with efficiency calculation
 */
export function getPlantWithEfficiency(plantId: number): PlantWithEfficiency | undefined {
  const plant = getPlantById(plantId)
  if (!plant) return undefined
  
  const downtimeMinutes = calculatePlantDowntime(plant.functional_location_prefix, 24)
  
  // Calculate efficiency (assuming 24 hours = 1440 minutes total)
  const totalMinutes = 1440
  const uptimeMinutes = totalMinutes - downtimeMinutes
  const efficiency = Math.max(0, Math.min(100, (uptimeMinutes / totalMinutes) * 100))
  
  return {
    ...plant,
    efficiency: Math.round(efficiency * 10) / 10, // Round to 1 decimal
    downtime_minutes: downtimeMinutes
  }
}

/**
 * Get all plants with efficiency
 */
export function getAllPlantsWithEfficiency(): PlantWithEfficiency[] {
  const plants = getAllPlants()
  return plants.map(plant => {
    const downtimeMinutes = calculatePlantDowntime(plant.functional_location_prefix, 24)
    const totalMinutes = 1440
    const uptimeMinutes = totalMinutes - downtimeMinutes
    const efficiency = Math.max(0, Math.min(100, (uptimeMinutes / totalMinutes) * 100))
    
    return {
      ...plant,
      efficiency: Math.round(efficiency * 10) / 10,
      downtime_minutes: downtimeMinutes
    }
  })
}

/**
 * Get plant area with real-time status from machine config and realtime data
 */
export function getPlantAreaWithStatus(areaId: number): PlantAreaWithStatus | undefined {
  const db = getDatabase()
  
  const area = db.prepare('SELECT * FROM plant_areas WHERE id = ?').get(areaId) as PlantArea | undefined
  if (!area) return undefined
  
  // If no machine_config_id, return default values
  if (!area.machine_config_id) {
    return {
      ...area,
      status: 'stopped',
      efficiency: 0,
      downtime: 0
    }
  }
  
  // Get machine config
  const machineConfig = db.prepare(`
    SELECT * FROM machine_configs WHERE id = ?
  `).get(area.machine_config_id) as any
  
  if (!machineConfig) {
    return {
      ...area,
      status: 'stopped',
      efficiency: 0,
      downtime: 0
    }
  }
  
  // Get real-time status from status_tag_id
  let status: 'running' | 'stopped' | 'fault' = 'stopped'
  
  if (machineConfig.status_tag_id) {
    const realtimeData = db.prepare(`
      SELECT value FROM realtime_data WHERE tag_id = ?
    `).get(machineConfig.status_tag_id) as { value: string } | undefined
    
    if (realtimeData) {
      const value = parseInt(realtimeData.value)
      // Assuming: 1 = running, 0 = stopped, 2+ = fault
      if (value === 1) status = 'running'
      else if (value >= 2) status = 'fault'
      else status = 'stopped'
    }
  }
  
  // Get efficiency from machine_statistics (most recent)
  const stats = db.prepare(`
    SELECT availability_percent 
    FROM machine_statistics 
    WHERE machine_config_id = ? 
    ORDER BY analysis_period_end DESC 
    LIMIT 1
  `).get(machineConfig.id) as { availability_percent: number } | undefined
  
  const efficiency = stats?.availability_percent || 0
  
  // Calculate downtime (placeholder - would need more complex logic)
  const downtime = 100 - efficiency
  
  return {
    ...area,
    status,
    efficiency: Math.round(efficiency),
    downtime: Math.round(downtime * 10) / 10
  }
}

/**
 * Get all areas for a plant with status
 */
export function getPlantAreasWithStatus(plantId: number): PlantAreaWithStatus[] {
  const areas = getPlantAreas(plantId)
  return areas.map(area => {
    const areaWithStatus = getPlantAreaWithStatus(area.id)
    return areaWithStatus || {
      ...area,
      status: 'stopped' as const,
      efficiency: 0,
      downtime: 0
    }
  })
}

