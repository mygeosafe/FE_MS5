-- Migration: Machine Configuration System
-- Description: Add tables for configurable machine areas, display configs, PM tracking, and app settings

-- App Settings table for storing global app configuration
CREATE TABLE IF NOT EXISTS app_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    setting_key TEXT NOT NULL UNIQUE,
    setting_value TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- PM Tracking table for maintenance scheduling
CREATE TABLE IF NOT EXISTS pm_tracking (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    machine_config_id INTEGER NOT NULL UNIQUE,
    last_maintenance_date DATE,
    maintenance_interval_days INTEGER NOT NULL DEFAULT 7,
    next_scheduled_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (machine_config_id) REFERENCES machine_configs(id) ON DELETE CASCADE
);

-- Junction table for many-to-many relationship between areas and machines
CREATE TABLE IF NOT EXISTS area_machines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plant_area_id INTEGER NOT NULL,
    machine_config_id INTEGER NOT NULL,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (plant_area_id) REFERENCES plant_areas(id) ON DELETE CASCADE,
    FOREIGN KEY (machine_config_id) REFERENCES machine_configs(id) ON DELETE CASCADE,
    UNIQUE(plant_area_id, machine_config_id)
);

-- Machine Display Configuration table for UI and tag mappings
CREATE TABLE IF NOT EXISTS machine_display_configs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    machine_config_id INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL,
    functional_location TEXT,
    status_tag_id INTEGER,
    speed_tag_id INTEGER,
    planned_tag_id INTEGER,
    planned_expression TEXT,
    total_count_tag_id INTEGER,
    ideal_cycle_time REAL,
    quality_tag_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (machine_config_id) REFERENCES machine_configs(id) ON DELETE CASCADE,
    FOREIGN KEY (status_tag_id) REFERENCES tags(id) ON DELETE SET NULL,
    FOREIGN KEY (speed_tag_id) REFERENCES tags(id) ON DELETE SET NULL,
    FOREIGN KEY (planned_tag_id) REFERENCES tags(id) ON DELETE SET NULL,
    FOREIGN KEY (total_count_tag_id) REFERENCES tags(id) ON DELETE SET NULL,
    FOREIGN KEY (quality_tag_id) REFERENCES tags(id) ON DELETE SET NULL
);

-- Update machine_fault_tags to add fault category
-- SQLite doesn't support ALTER TABLE ADD COLUMN with constraints
-- Check if the table exists and recreate with new schema
CREATE TABLE IF NOT EXISTS machine_fault_tags_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    machine_config_id INTEGER NOT NULL,
    fault_tag_id INTEGER NOT NULL,
    fault_description TEXT,
    fault_category TEXT CHECK(fault_category IN ('internal', 'utilities', 'operations', 'upstream', 'downstream')) DEFAULT 'internal',
    display_order INTEGER DEFAULT 999,
    FOREIGN KEY (fault_tag_id) REFERENCES tags(id) ON DELETE CASCADE,
    FOREIGN KEY (machine_config_id) REFERENCES machine_configs(id) ON DELETE CASCADE
);

-- Copy existing data if machine_fault_tags exists
-- Handle both cases: with and without display_order column
INSERT OR IGNORE INTO machine_fault_tags_new (id, machine_config_id, fault_tag_id, fault_description, fault_category, display_order)
SELECT 
    id, 
    machine_config_id, 
    fault_tag_id, 
    fault_description,
    CASE 
        WHEN fault_description LIKE '%Internal%' THEN 'internal'
        WHEN fault_description LIKE '%Upstream%' THEN 'upstream'
        WHEN fault_description LIKE '%Downstream%' THEN 'downstream'
        WHEN fault_description LIKE '%Operations%' THEN 'operations'
        WHEN fault_description LIKE '%Utilities%' THEN 'utilities'
        ELSE 'internal'
    END as fault_category,
    999 as display_order
FROM machine_fault_tags
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type='table' AND name='machine_fault_tags');

-- Drop old table and rename new one
DROP TABLE IF EXISTS machine_fault_tags;
ALTER TABLE machine_fault_tags_new RENAME TO machine_fault_tags;

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_area_machines_area ON area_machines(plant_area_id);
CREATE INDEX IF NOT EXISTS idx_area_machines_machine ON area_machines(machine_config_id);
CREATE INDEX IF NOT EXISTS idx_area_machines_order ON area_machines(plant_area_id, display_order);
CREATE INDEX IF NOT EXISTS idx_pm_tracking_machine ON pm_tracking(machine_config_id);
CREATE INDEX IF NOT EXISTS idx_pm_tracking_next_date ON pm_tracking(next_scheduled_date);
CREATE INDEX IF NOT EXISTS idx_machine_display_configs_machine ON machine_display_configs(machine_config_id);
CREATE INDEX IF NOT EXISTS idx_app_settings_key ON app_settings(setting_key);
CREATE INDEX IF NOT EXISTS idx_machine_fault_tags_machine ON machine_fault_tags(machine_config_id);
CREATE INDEX IF NOT EXISTS idx_machine_fault_tags_category ON machine_fault_tags(fault_category);

-- Insert default config mode setting
INSERT OR IGNORE INTO app_settings (setting_key, setting_value) VALUES ('config_mode', 'false');

