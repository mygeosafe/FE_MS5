# Database Integration Documentation

## Overview

This document describes the complete integration between the Next.js web application and the SQLite database located at `/Users/tomcotham/TagData_Scanner-1/plc_data.db` (development) or `C:\PLCScanner\plc_data.db` (production).

## Database Connection

- **File**: `lib/db/connection.ts`
- **Package**: `better-sqlite3`
- **Path Configuration**: Set via `DB_PATH` environment variable in `.env.local`

## New Tables Created

The following tables were added to support the web application:

### 1. `plants`
Stores plant information (Bread Plant, Crumpet Plant)
- `id` - Primary key
- `name` - Plant name
- `functional_location_prefix` - Prefix for filtering maintenance records (e.g., "W1 /BP01/")
- `created_at` - Timestamp

### 2. `plant_areas`
Stores plant areas (Mixing, Baking, Packaging)
- `id` - Primary key
- `plant_id` - Foreign key to plants
- `name` - Area name
- `machine_config_id` - Links to machine_configs table
- `display_order` - For sorting
- `created_at` - Timestamp

### 3. `actions`
Stores all action items (daily, medium-term, long-term)
- `id` - Primary key
- `category` - 'daily', 'medium-term', or 'long-term'
- `title` - Action title
- `short_description` - Brief description
- `long_description` - Detailed description
- `priority` - 'low', 'medium', or 'high'
- `status` - 'pending', 'in-progress', 'awaiting-parts', or 'complete'
- `owner` - Person responsible
- `due_date` - Due date
- `follow_up_date` - Follow-up datetime
- `wo_number` - Work order number
- `department` - Department
- `priority_order` - For daily action sorting
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### 4. `action_logs`
Activity log for actions
- `id` - Primary key
- `action_id` - Foreign key to actions
- `timestamp` - Log entry timestamp
- `author` - Person who made the change
- `action_type` - 'created', 'note_added', 'escalated', 'closed', 'status_updated'
- `details` - Log details
- `wo_number` - Associated work order

### 5. `health_safety_incidents`
H&S incidents tracking
- `id` - Primary key
- `title` - Incident title
- `severity` - 'low', 'medium', or 'high'
- `area` - Affected area
- `status` - 'open' or 'resolved'
- `incident_date` - Date of incident
- `created_at` - Creation timestamp

### 6. `health_safety_campaigns`
Safety campaigns
- `id` - Primary key
- `title` - Campaign title
- `description` - Campaign description
- `start_date` - Start date
- `end_date` - End date
- `progress` - Progress percentage (0-100)
- `created_at` - Creation timestamp

### 7. `communications`
System communications
- `id` - Primary key
- `title` - Communication title
- `category` - Communication category
- `description` - Message details
- `priority` - 'normal', 'high', or 'urgent'
- `posted_by` - Author
- `created_at` - Creation timestamp

### 8. `manual_metrics`
Manually input metrics (for data not yet in database)
- `id` - Primary key
- `metric_date` - Date for metrics (unique)
- `bread_plant_damage_percent` - Bread plant damage %
- `crumpet_plant_damage_percent` - Crumpet plant damage %
- `zm01_count` - ZM01 work order count
- `zm02_count` - ZM02 preventive maintenance count
- `zm02_compliance_percent` - ZM02 compliance %
- `created_at` - Creation timestamp

## Web App Variables → Database Mapping

### Home Page (`components/home-page.tsx`)

| Variable | Source | Calculation |
|----------|--------|-------------|
| Bread Plant Efficiency | `GET /api/plants` | `(1440 - downtime_minutes) / 1440 * 100` |
| Crumpet Plant Efficiency | `GET /api/plants` | `(1440 - downtime_minutes) / 1440 * 100` |
| Downtime Minutes | `maintenance_records` | `SUM(breakdown_duration) WHERE functional_location LIKE 'W1 /BP01/%' AND date >= last_24h` |
| Urgent Actions Count | `GET /api/actions/top-priority` | Count of actions with `due_date < today` |
| Plant Area Status | `realtime_data` + `machine_configs` | Real-time tag value from `status_tag_id` |
| Plant Area Efficiency | `machine_statistics` | Latest `availability_percent` for machine |

### Actions Page (`components/actions-page.tsx`)

| Variable | Source | API Endpoint |
|----------|--------|--------------|
| All Actions | `actions` table | `GET /api/actions` |
| Actions by Category | `actions` table | `GET /api/actions?category={category}` |
| Action Logs | `action_logs` table | Included in action response |
| Suggested Actions | `maintenance_records` | `GET /api/actions/suggested` |
| Top Priority Actions | `actions` table | `GET /api/actions/top-priority?limit=3` |

**Suggested Actions** are generated from `maintenance_records` where:
- `pm_activity` LIKE '%RB Reactive Breakd%' OR '%RR Reactive Runnin%'
- `date` >= last 24 hours

### KPI Page (`components/kpi-page.tsx`)

#### Plant KPIs

| KPI | Source | Calculation |
|-----|--------|-------------|
| Bread Plant Downtime | `maintenance_records` | `GET /api/kpis/downtime?plant=bread&hoursBack=24` |
| Crumpet Plant Downtime | `maintenance_records` | `GET /api/kpis/downtime?plant=crumpet&hoursBack=24` |
| Overall Downtime | Calculated | Sum of both plants |
| Bread Plant Damage % | `manual_metrics` | `GET /api/kpis/manual-metrics` → `bread_plant_damage_percent` |
| Crumpet Plant Damage % | `manual_metrics` | `GET /api/kpis/manual-metrics` → `crumpet_plant_damage_percent` |

**Downtime Breakdown Details** from `maintenance_records`:
- `equipment` → Equipment name
- `order_header` → Issue description
- `breakdown_duration` → Duration in minutes
- `time_start` → Time of incident
- `work_order` → Work order number
- `engineer` → Assigned engineer

#### Engineering KPIs

| KPI | Source | Calculation |
|-----|--------|-------------|
| ZM02 Compliance % | `manual_metrics` | `GET /api/kpis/manual-metrics` → `zm02_compliance_percent` |
| ZM03s Raised (24h) | `maintenance_records` | `GET /api/kpis/zm03?hoursBack=24` |
| ZM01s Created | `manual_metrics` | `GET /api/kpis/manual-metrics` → `zm01_count` |
| ZM02 Count | `manual_metrics` | `GET /api/kpis/manual-metrics` → `zm02_count` |
| ZM01s from ZM02s % | Calculated | `(zm01_count / zm02_count) * 100` |

**ZM03 Count** - Maintenance records where:
```sql
SELECT COUNT(*) FROM maintenance_records
WHERE (pm_activity LIKE '%RB Reactive Breakd%' OR pm_activity LIKE '%RR Reactive Runnin%')
AND date >= last_24h
```

### Health & Safety Page (`components/health-safety-page.tsx`)

| Variable | Source | API Endpoint |
|----------|--------|--------------|
| Days Since Last Incident | `health_safety_incidents` | Calculated in `GET /api/health-safety/metrics` |
| Safety Compliance Rate | Calculated | `GET /api/health-safety/metrics` |
| Active Campaigns | `health_safety_campaigns` | `GET /api/health-safety/campaigns?activeOnly=true` |
| Recent Incidents | `health_safety_incidents` | `GET /api/health-safety/incidents?daysBack=180` |

### Communications (`components/active-comms-card.tsx`)

| Variable | Source | API Endpoint |
|----------|--------|--------------|
| Recent Communications | `communications` table | `GET /api/communications?limit=10` |

## API Routes Reference

### Plants & Real-time Data
- `GET /api/plants` - All plants with efficiency
- `GET /api/plants/[id]/areas` - Plant areas with real-time status
- `GET /api/plants/[id]/statistics` - Plant statistics

### Actions
- `GET /api/actions` - All actions (optional `?category=` filter)
- `POST /api/actions` - Create action
- `PUT /api/actions/[id]` - Update action
- `DELETE /api/actions/[id]` - Delete action
- `POST /api/actions/[id]/status` - Update action status
- `PUT /api/actions/priority-order` - Update daily action order
- `GET /api/actions/top-priority?limit=3` - Top priority actions
- `GET /api/actions/suggested?hoursBack=24` - Suggested actions from downtime

### KPIs
- `GET /api/kpis/downtime?plant={bread|crumpet}&hoursBack=24` - Plant downtime
- `GET /api/kpis/downtime?plant={bread|crumpet}&breakdown=true` - Downtime details
- `GET /api/kpis/downtime?plant={bread|crumpet}&history=true` - 7-day history
- `GET /api/kpis/zm03?hoursBack=24` - ZM03 count
- `GET /api/kpis/manual-metrics?date=YYYY-MM-DD` - Get manual metrics
- `POST /api/kpis/manual-metrics` - Upsert manual metrics

### Health & Safety
- `GET /api/health-safety/incidents?daysBack=180` - Recent incidents
- `POST /api/health-safety/incidents` - Create incident
- `GET /api/health-safety/campaigns?activeOnly=true` - Active campaigns
- `POST /api/health-safety/campaigns` - Create campaign
- `GET /api/health-safety/metrics` - Safety metrics

### Communications
- `GET /api/communications?limit=10` - Recent communications
- `POST /api/communications` - Create communication

## Real-time Data Flow

### Plant Status (Running/Stopped/Fault)

1. Get machine config: `machine_configs.status_tag_id`
2. Look up tag: `tags` table
3. Get current value: `realtime_data.value` WHERE `tag_id = status_tag_id`
4. Interpret value:
   - `1` = Running
   - `0` = Stopped
   - `2+` = Fault

### Plant Efficiency

1. Get machine config: `machine_configs.id`
2. Query statistics: `machine_statistics.availability_percent`
3. Use most recent: `ORDER BY analysis_period_end DESC LIMIT 1`

## Manual Metrics Input

Access the manual metrics form at `/metrics` to input:
- Bread Plant Damage %
- Crumpet Plant Damage %
- ZM01 Count
- ZM02 Count
- ZM02 Compliance %

These metrics are stored in the `manual_metrics` table and used by the KPI page until they are available directly from the database.

## Query Helper Functions

All database queries are centralized in `lib/db/queries/`:
- `plants.ts` - Plant and area queries
- `actions.ts` - Action CRUD operations
- `kpis.ts` - KPI calculations
- `health-safety.ts` - H&S queries
- `communications.ts` - Communication queries

## Migration & Seeding

### Run Migrations
```bash
npx tsx lib/db/migrate.ts
```

### Seed Initial Data
```bash
npx tsx lib/db/seed.ts
```

## Environment Setup

Create `.env.local` in project root:
```
# Mac development
DB_PATH=/Users/tomcotham/TagData_Scanner-1/plc_data.db

# Windows production (comment out for dev)
# DB_PATH=C:\PLCScanner\plc_data.db
```

## Testing

Test API endpoints:
```bash
# Start dev server
npm run dev

# Test endpoints
curl http://localhost:3000/api/plants
curl http://localhost:3000/api/actions
curl "http://localhost:3000/api/kpis/downtime?plant=bread&hoursBack=24"
curl http://localhost:3000/api/actions/suggested
```

## Future Enhancements

As more data becomes available in the database, the following can be moved from `manual_metrics`:

1. **ZM01 Count** - Can be calculated from `maintenance_records` when all work orders are captured
2. **ZM02 Count** - Can be calculated from `maintenance_records` when PM activities are tracked
3. **Damage Data** - Can be pulled from quality/damage tracking tables when implemented

Update the query functions in `lib/db/queries/kpis.ts` to use the database tables instead of `manual_metrics`.


