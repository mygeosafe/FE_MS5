-- Migration: Web App Tables
-- Description: Add tables for Actions, Plants, Health & Safety, Communications, and Manual Metrics

-- Plants table
CREATE TABLE IF NOT EXISTS plants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    functional_location_prefix TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Plant Areas table
CREATE TABLE IF NOT EXISTS plant_areas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plant_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    machine_config_id INTEGER,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE,
    FOREIGN KEY (machine_config_id) REFERENCES machine_configs(id) ON DELETE SET NULL
);

-- Actions table
CREATE TABLE IF NOT EXISTS actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL CHECK(category IN ('daily', 'medium-term', 'long-term')),
    title TEXT NOT NULL,
    short_description TEXT NOT NULL,
    long_description TEXT,
    priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high')),
    status TEXT NOT NULL CHECK(status IN ('pending', 'in-progress', 'awaiting-parts', 'complete')),
    owner TEXT NOT NULL,
    due_date DATE NOT NULL,
    follow_up_date TIMESTAMP NOT NULL,
    wo_number TEXT,
    department TEXT,
    priority_order INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Action Logs table
CREATE TABLE IF NOT EXISTS action_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action_id INTEGER NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    author TEXT NOT NULL,
    action_type TEXT NOT NULL CHECK(action_type IN ('created', 'note_added', 'escalated', 'closed', 'status_updated')),
    details TEXT NOT NULL,
    wo_number TEXT,
    FOREIGN KEY (action_id) REFERENCES actions(id) ON DELETE CASCADE
);

-- Health & Safety Incidents table
CREATE TABLE IF NOT EXISTS health_safety_incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    severity TEXT NOT NULL CHECK(severity IN ('low', 'medium', 'high')),
    area TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('open', 'resolved')),
    incident_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Health & Safety Campaigns table
CREATE TABLE IF NOT EXISTS health_safety_campaigns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    progress INTEGER DEFAULT 0 CHECK(progress >= 0 AND progress <= 100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Communications table
CREATE TABLE IF NOT EXISTS communications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    priority TEXT NOT NULL CHECK(priority IN ('normal', 'high', 'urgent')),
    posted_by TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Manual Metrics table
CREATE TABLE IF NOT EXISTS manual_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    metric_date DATE NOT NULL UNIQUE,
    bread_plant_damage_percent REAL,
    crumpet_plant_damage_percent REAL,
    zm01_count INTEGER,
    zm02_count INTEGER,
    zm02_compliance_percent REAL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_actions_category ON actions(category);
CREATE INDEX IF NOT EXISTS idx_actions_status ON actions(status);
CREATE INDEX IF NOT EXISTS idx_actions_due_date ON actions(due_date);
CREATE INDEX IF NOT EXISTS idx_actions_priority_order ON actions(priority_order);
CREATE INDEX IF NOT EXISTS idx_action_logs_action_id ON action_logs(action_id);
CREATE INDEX IF NOT EXISTS idx_plant_areas_plant_id ON plant_areas(plant_id);
CREATE INDEX IF NOT EXISTS idx_health_safety_incidents_date ON health_safety_incidents(incident_date);
CREATE INDEX IF NOT EXISTS idx_health_safety_campaigns_dates ON health_safety_campaigns(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_communications_created_at ON communications(created_at);
CREATE INDEX IF NOT EXISTS idx_manual_metrics_date ON manual_metrics(metric_date);


