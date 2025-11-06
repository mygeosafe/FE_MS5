// Database types matching the SQLite schema

// Existing tables from PLC database
export interface PLC {
  id: number
  name: string
  controller_type: 'ControlLogix' | 'CompactLogix' | 'MicroLogix'
  ip_address: string
  poll_interval_seconds: number
  slot: number
  enabled: number
  created_at: string
}

export interface Tag {
  id: number
  plc_id: number
  tag_name: string
  data_type: string
  local_name: string
  created_at: string
}

export interface RealtimeData {
  tag_id: number
  value: string
  timestamp: string
  quality: string
}

export interface MachineConfig {
  id: number
  machine_name: string
  plc_id: number
  status_tag_id: number | null
  speed_tag_id: number | null
  min_speed_threshold: number
  enabled: number
  created_at: string
  updated_at: string
  planned_status_tag_id: number | null
  planned_status_value: string | null
}

export interface MachineStatistics {
  id: number
  machine_config_id: number
  analysis_period_start: string
  analysis_period_end: string
  total_runtime_seconds: number
  total_downtime_seconds: number
  availability_percent: number
  downtime_event_count: number
  mtbf_seconds: number
  mttr_seconds: number
  created_at: string
}

export interface DowntimeEvent {
  id: number
  machine_config_id: number
  start_time: string
  end_time: string | null
  duration_seconds: number | null
  primary_fault_tag_id: number | null
  fault_description: string | null
  is_ongoing: number
  created_at: string
  duration_category: string | null
  event_type: string
}

export interface MaintenanceRecord {
  id: number
  functional_location: string | null
  equipment: string | null
  work_order: string
  order_header: string | null
  engineer: string | null
  breakdown_duration: number | null
  date: string
  time_start: string
  activity_text: string | null
  pm_activity: string | null
  email_message_id: string | null
  email_uid: number | null
  created_at: string
  updated_at: string
}

export interface DailySummary {
  id: number
  summary_date: string
  total_machines: number
  machines_with_downtime: number
  total_downtime_seconds: number
  total_runtime_seconds: number
  avg_availability_percent: number
  total_downtime_events: number
  worst_machine_config_id: number | null
  worst_machine_downtime_seconds: number
  most_common_fault_tag_id: number | null
  most_common_fault_count: number
  created_at: string
}

// New tables for web app

export interface Plant {
  id: number
  name: string
  functional_location_prefix: string
  created_at: string
}

export interface PlantArea {
  id: number
  plant_id: number
  name: string
  machine_config_id: number | null
  display_order: number
  created_at: string
}

export interface Action {
  id: number
  category: 'daily' | 'medium-term' | 'long-term'
  title: string
  short_description: string
  long_description: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'in-progress' | 'awaiting-parts' | 'complete'
  owner: string
  due_date: string
  follow_up_date: string
  wo_number: string | null
  department: string | null
  priority_order: number | null
  created_at: string
  updated_at: string
}

export interface ActionLog {
  id: number
  action_id: number
  timestamp: string
  author: string
  action_type: 'created' | 'note_added' | 'escalated' | 'closed' | 'status_updated'
  details: string
  wo_number: string | null
}

export interface HealthSafetyIncident {
  id: number
  title: string
  severity: 'low' | 'medium' | 'high'
  area: string
  status: 'open' | 'resolved'
  incident_date: string
  created_at: string
}

export interface HealthSafetyCampaign {
  id: number
  title: string
  description: string
  start_date: string
  end_date: string
  progress: number
  created_at: string
}

export interface Communication {
  id: number
  title: string
  category: string
  description: string
  priority: 'normal' | 'high' | 'urgent'
  posted_by: string
  created_at: string
}

export interface ManualMetric {
  id: number
  metric_date: string
  bread_plant_damage_percent: number | null
  crumpet_plant_damage_percent: number | null
  zm01_count: number | null
  zm02_count: number | null
  zm02_compliance_percent: number | null
  created_at: string
}

// Machine Configuration System tables

export interface AppSettings {
  id: number
  setting_key: string
  setting_value: string | null
  created_at: string
  updated_at: string
}

export interface PMTracking {
  id: number
  machine_config_id: number
  last_maintenance_date: string | null
  maintenance_interval_days: number
  next_scheduled_date: string | null
  created_at: string
  updated_at: string
}

export interface AreaMachines {
  id: number
  plant_area_id: number
  machine_config_id: number
  display_order: number
  created_at: string
}

export interface MachineDisplayConfig {
  id: number
  machine_config_id: number
  name: string
  functional_location: string | null
  status_tag_id: number | null
  speed_tag_id: number | null
  planned_tag_id: number | null
  planned_expression: string | null
  total_count_tag_id: number | null
  ideal_cycle_time: number | null
  quality_tag_id: number | null
  created_at: string
  updated_at: string
}

export interface MachineFaultTag {
  id: number
  machine_config_id: number
  fault_tag_id: number
  fault_description: string | null
  fault_category: 'internal' | 'utilities' | 'operations' | 'upstream' | 'downstream'
  display_order: number
}

// API response types
export interface PlantWithEfficiency extends Plant {
  efficiency: number
  downtime_minutes: number
}

export interface PlantAreaWithStatus extends PlantArea {
  status: 'running' | 'stopped' | 'fault'
  efficiency: number
  downtime: number
}

export interface SuggestedAction {
  id: number
  eventType: string
  description: string
  timestamp: string
  duration: number
  affectedLine: string
  work_order: string
  engineer: string
}

export interface DowntimeBreakdown {
  equipment: string
  issue: string
  duration: number
  time: string
  work_order: string
  engineer: string
}

// Machine-related extended types
export interface MachineWithDetails extends MachineDisplayConfig {
  machine_config: MachineConfig
  pm_tracking: PMTracking | null
}

export interface MachineRealtimeData {
  machineId: number
  status: 'running' | 'stopped' | 'fault'
  efficiency: number
  downtime: number
  oee: number
  production: number
  quality: number
  lastMaintenance: string | null
  nextMaintenance: string | null
  faultDescription: string | null
  timestamp: string
}

export interface AreaWithMachines extends PlantArea {
  machines: MachineWithDetails[]
}

export interface FaultTagUpload {
  tag_name: string
  description: string
  category: 'internal' | 'utilities' | 'operations' | 'upstream' | 'downstream'
}


