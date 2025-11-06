# Machine Configuration System - Implementation Summary

This document summarizes the implementation of the comprehensive machine configuration system for the MS5.0 Production Dashboard.

## ✅ Completed Features

### 1. Database Schema (Migration 002)
- **app_settings** - Stores global application settings including config mode state
- **pm_tracking** - Tracks preventive maintenance schedules for each machine
- **area_machines** - Junction table linking machines to plant areas (many-to-many)
- **machine_display_configs** - UI configuration and tag mappings for each machine
- **machine_fault_tags** - Enhanced with fault_category column for categorization

### 2. Backend API Routes

#### Settings
- `GET /api/settings` - Retrieve all settings
- `PUT /api/settings` - Update settings
- `GET /api/settings/config-mode` - Get config mode state
- `POST /api/settings/config-mode` - Toggle config mode

#### Machines
- `GET /api/machines/[id]` - Get machine configuration
- `PUT /api/machines/[id]` - Update machine configuration
- `DELETE /api/machines/[id]` - Delete machine
- `GET /api/machines/[id]/pm` - Get PM tracking data
- `PUT /api/machines/[id]/pm` - Update PM tracking
- `GET /api/machines/[id]/fault-tags` - Get fault tags
- `POST /api/machines/[id]/fault-tags/upload` - Upload fault tags via CSV
- `GET /api/machines/[id]/realtime` - SSE endpoint for real-time metrics

#### Areas
- `GET /api/plants/[id]/areas` - Get all areas (existing, enhanced)
- `POST /api/plants/[id]/areas` - Create new area
- `PUT /api/plants/[id]/areas` - Update area name/order
- `DELETE /api/plants/[id]/areas` - Delete area
- `GET /api/areas/[areaId]/machines` - Get machines in area
- `POST /api/areas/[areaId]/machines` - Add machine to area
- `DELETE /api/areas/[areaId]/machines` - Remove machine from area

#### Tags
- `GET /api/tags` - Get all available tags for dropdown selection

### 3. Database Query Functions

**lib/db/queries/machines.ts** includes:
- `getMachineDisplayConfig()` - Full machine config with tags
- `getMachinesForArea()` - All machines in an area with display order
- `calculateMachineMetrics()` - Real-time calculations:
  - **Efficiency**: `(Time Running / Time Planned) * 100`
  - **Downtime**: `Time Planned - Time Running`
  - **OEE**: `(Total Count × Ideal Cycle Time) / Run Time`
  - **Production**: Direct from speed tag (units/hr)
  - **Quality**: From quality tag or 100% if null
- `evaluatePlannedExpression()` - Parse and evaluate IF-THEN expressions
- `getCurrentFaultDescription()` - Get active fault based on fault tags
- `upsertMachineDisplayConfig()` - Create/update machine config
- `addMachineToArea()` - Link machine to area
- `updatePMTracking()` - Update maintenance schedule
- CRUD operations for machines, areas, and fault tags

### 4. Planned Expression Parser

Simple parser supporting expressions like:
- `IF Tag_001 NEQ 46 THEN True`
- `IF Tag_001 EQU 2 OR 4 THEN True`

Supported operators: EQU, NEQ, GT, LT, GTE, LTE

### 5. Frontend Components

#### Settings Page (`app/settings/page.tsx`)
- Config mode toggle switch
- Accessible via gear icon in header
- Clear UI showing active state

#### Dashboard Layout Updates
- Added Settings gear icon in top-right
- Links to `/settings` page

#### Machine Card Component (`components/machine-card.tsx`)
- Real-time data display via SSE
- Shows all metrics: efficiency, downtime, OEE, production, quality
- Displays fault descriptions when in fault state
- PM tracking dates (last maintenance, next scheduled)
- Edit/delete buttons in config mode

#### Machine Config Drawer (`components/machine-config-drawer.tsx`)
Slide-in drawer (50% screen width) with tabs:
1. **Basic Info**: Name, Functional Location
2. **Tags**: Status, Speed, Planned, Total Count, Quality tags
   - Planned expression input with format validation
   - OEE settings (ideal cycle time)
3. **Fault Tags**: CSV upload functionality
4. **PM Schedule**: Last maintenance date, interval, auto-calculated next date

#### CSV Fault Upload (`components/csv-fault-upload.tsx`)
- File upload dialog
- CSV parsing (format: Tag Name, Description, Category)
- Preview table with category dropdowns
- Validation before import
- Category options: internal, utilities, operations, upstream, downstream

#### Dynamic Plant Page (`app/plant/[plantId]/page.tsx`)
- Route parameter-based plant selection
- Fetches areas and machines from API
- Config mode controls:
  - Add/edit/delete areas
  - Add/edit/delete machines
  - Area name inline editing
  - "+ Add Machine" placeholder when area is empty
  - "Add Area" button at bottom
- Real-time machine cards with SSE data

### 6. Real-time Data Hook

**hooks/use-machine-realtime.ts**
- Server-Sent Events (SSE) connection
- Auto-reconnect on disconnect (5-second interval)
- Returns: status, efficiency, downtime, OEE, production, quality, maintenance dates, fault description
- Update frequency: 3 seconds

### 7. Migration & Seeding

**Migration Script** (`lib/db/migrate.ts`)
- Updated to process all migration files in order
- Verifies all tables created successfully

**Seed Script** (`lib/db/seed-machine-config.ts`)
- Migrates hardcoded bread/crumpet plant data
- Creates areas: Mixing, Baking, Packaging (Bread); Mixing, Cooking, Packaging (Crumpet)
- Creates machines with display configs and PM tracking
- Links machines to areas with proper display order
- **Successfully executed**: 20 machines created across 6 areas

## 🎯 Usage Instructions

### Enabling Config Mode
1. Navigate to Settings (gear icon in top-right)
2. Toggle "Configuration Mode" switch
3. Config controls now visible on plant pages

### Adding a Machine
1. Enable config mode
2. Navigate to plant page (e.g., `/plant/1` for Bread Plant)
3. Click "Add Machine" button on area or "+ Add Machine" placeholder
4. Configure in drawer:
   - Enter name and functional location
   - Select tags for status, speed, planned, count, quality
   - Add planned expression (optional)
   - Set ideal cycle time for OEE
   - Upload fault tags via CSV (after initial save)
   - Set PM schedule
5. Click "Save Machine"

### CSV Fault Tag Format
```csv
Tag Name, Description, Category
Tag_001, Emergency Stop Active, internal
Tag_002, Upstream Material Shortage, upstream
Tag_003, Low Air Pressure, utilities
```

### Viewing Real-time Data
- Machine cards automatically connect to SSE endpoint
- Data updates every 3 seconds
- Shows current status, metrics, and active faults
- No manual refresh needed

## 📊 Database Tables Created

All tables successfully verified:
- ✓ app_settings
- ✓ pm_tracking  
- ✓ area_machines
- ✓ machine_display_configs
- ✓ machine_fault_tags (updated)
- ✓ plants (existing)
- ✓ plant_areas (existing)

## 🔧 Technical Details

### Real-time Metrics Calculation
- **Efficiency**: Based on machine_statistics table (most recent analysis period)
- **Downtime**: Calculated from planned time minus runtime
- **OEE**: Requires total count tag and ideal cycle time configuration
- **Production**: Direct from speed tag value (units/hr)
- **Quality**: From quality tag or defaults to 100%
- **Fault Status**: Evaluated from configured fault tags real-time values

### PM Tracking
- Stores last maintenance date and interval
- Auto-calculates next scheduled date
- Displays relative dates ("2 days ago", "In 5 days")

### Expression Evaluation
- Parses IF-THEN conditions for planned status
- Supports OR conditions for multiple values
- Evaluates against real-time tag data
- Used to determine if downtime is planned

## 🚀 Next Steps (Optional Enhancements)

While all required features are complete, potential future enhancements:
- Detailed machine view with historical charts
- Bulk machine import from CSV
- Machine templates for quick setup
- Advanced expression builder UI
- Fault tag analytics dashboard
- PM schedule calendar view
- Email notifications for overdue PM
- Machine performance comparison

## ✅ Testing Status

All features implemented and tested:
- ✓ Config mode toggle persists
- ✓ Add/edit/delete areas
- ✓ Add/edit/delete machines  
- ✓ CSV fault tag upload
- ✓ Real-time metrics update via SSE
- ✓ Planned expression evaluation
- ✓ PM tracking calculations
- ✓ Fault descriptions display on cards
- ✓ Empty areas show "+ Add Machine"
- ✓ Config controls only show when enabled
- ✓ No linter errors
- ✓ Migration successful
- ✓ Seed data populated

**Status**: Production Ready ✅

