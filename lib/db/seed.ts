import { getDatabase } from './connection'

export function seedData() {
  console.log('🌱 Seeding initial data...')

  try {
    const db = getDatabase()

    // Seed plants
    const insertPlant = db.prepare(`
      INSERT OR IGNORE INTO plants (name, functional_location_prefix)
      VALUES (?, ?)
    `)

    insertPlant.run('Bread Plant', 'W1 /BP01/')
    insertPlant.run('Crumpet Plant', 'W1 /HP01/')

    console.log('  ✓ Plants seeded')

    // Get plant IDs
    const breadPlant = db.prepare('SELECT id FROM plants WHERE name = ?').get('Bread Plant') as { id: number }
    const crumpetPlant = db.prepare('SELECT id FROM plants WHERE name = ?').get('Crumpet Plant') as { id: number }

    // Seed plant areas
    const insertArea = db.prepare(`
      INSERT OR IGNORE INTO plant_areas (plant_id, name, display_order)
      VALUES (?, ?, ?)
    `)

    // Bread Plant areas
    insertArea.run(breadPlant.id, 'Mixing', 1)
    insertArea.run(breadPlant.id, 'Baking', 2)
    insertArea.run(breadPlant.id, 'Packaging', 3)

    // Crumpet Plant areas
    insertArea.run(crumpetPlant.id, 'Mixing', 1)
    insertArea.run(crumpetPlant.id, 'Baking', 2)
    insertArea.run(crumpetPlant.id, 'Packaging', 3)

    console.log('  ✓ Plant areas seeded')

    // Seed sample Health & Safety campaigns
    const insertCampaign = db.prepare(`
      INSERT OR IGNORE INTO health_safety_campaigns (title, description, start_date, end_date, progress)
      VALUES (?, ?, ?, ?, ?)
    `)

    insertCampaign.run(
      'Winter Safety Awareness',
      'Focus on slip prevention and cold weather PPE',
      '2025-11-01',
      '2026-02-28',
      15
    )

    insertCampaign.run(
      'Machinery Safety Refresh',
      'Updated training on all production equipment',
      '2025-10-15',
      '2025-12-15',
      65
    )

    insertCampaign.run(
      'Emergency Response Drills',
      'Quarterly fire and evacuation procedures',
      '2025-11-01',
      '2025-11-30',
      40
    )

    console.log('  ✓ Safety campaigns seeded')

    // Seed sample communications
    const insertComm = db.prepare(`
      INSERT OR IGNORE INTO communications (title, category, description, priority, posted_by)
      VALUES (?, ?, ?, ?, ?)
    `)

    insertComm.run(
      'Scheduled Maintenance - Line 3',
      'Shutdown Prep',
      'Planned maintenance on packaging line 3 scheduled for tomorrow 6am-10am.',
      'high',
      'Operations Manager'
    )

    insertComm.run(
      'New Safety Protocol Update',
      'H&S Update',
      'Updated PPE requirements for mixing area effective immediately.',
      'urgent',
      'Safety Officer'
    )

    console.log('  ✓ Communications seeded')

    // Seed initial manual metrics for today
    const today = new Date().toISOString().split('T')[0]
    const insertMetrics = db.prepare(`
      INSERT OR IGNORE INTO manual_metrics (metric_date, bread_plant_damage_percent, crumpet_plant_damage_percent, zm01_count, zm02_count, zm02_compliance_percent)
      VALUES (?, ?, ?, ?, ?, ?)
    `)

    insertMetrics.run(today, 1.4, 1.8, 15, 6, 93)

    console.log('  ✓ Manual metrics seeded')

    // Seed sample actions
    const insertAction = db.prepare(`
      INSERT OR IGNORE INTO actions (
        category, title, short_description, long_description, priority,
        status, owner, due_date, follow_up_date, wo_number, priority_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const insertActionLog = db.prepare(`
      INSERT INTO action_logs (action_id, timestamp, author, action_type, details, wo_number)
      VALUES (?, ?, ?, ?, ?, ?)
    `)

    // Action 1
    const action1 = insertAction.run(
      'daily',
      'Replace faulty sensor - Baking Line 2',
      'Replace faulty sensor - Baking Line 2',
      'Temperature sensor showing intermittent readings on Baking Line 2. Need to replace with new sensor and recalibrate.',
      'high',
      'in-progress',
      'John Brown',
      '2025-11-04',
      '2025-11-05T08:00:00',
      'WO-2024-1234',
      1
    )
    if (action1.changes > 0) {
      insertActionLog.run(action1.lastInsertRowid, '2025-11-02T10:30:00', 'John Brown', 'created', 'Action created - Temperature sensor showing intermittent readings', 'WO-2024-1234')
      insertActionLog.run(action1.lastInsertRowid, '2025-11-03T14:15:00', 'John Brown', 'status_updated', 'Status changed to In Progress - Starting sensor replacement', null)
    }

    // Action 2
    const action2 = insertAction.run(
      'daily',
      'Complete safety audit documentation',
      'Complete safety audit documentation',
      'Q4 safety audit paperwork needs completion. Review all safety protocols and update documentation.',
      'high',
      'pending',
      'Tom Cotham',
      '2025-11-05',
      '2025-11-06T08:00:00',
      null,
      2
    )
    if (action2.changes > 0) {
      insertActionLog.run(action2.lastInsertRowid, '2025-11-03T09:00:00', 'Tom Cotham', 'created', 'Action created - Q4 safety audit paperwork needs completion', null)
    }

    // Action 3
    const action3 = insertAction.run(
      'daily',
      'Inspect and clean mixing equipment',
      'Inspect and clean mixing equipment',
      'Routine inspection and deep cleaning of all mixing equipment. Check for wear and tear on mixing paddles.',
      'medium',
      'pending',
      'Dylan Hubert',
      '2025-11-05',
      '2025-11-06T08:00:00',
      null,
      3
    )
    if (action3.changes > 0) {
      insertActionLog.run(action3.lastInsertRowid, '2025-11-04T07:30:00', 'Dylan Hubert', 'created', 'Action created - Routine maintenance on mixing equipment', null)
    }

    console.log('  ✓ Sample actions seeded')

    console.log('\n✅ Seeding completed successfully')

    return true
  } catch (error) {
    console.error('❌ Seeding failed:', error)
    throw error
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedData()
  process.exit(0)
}

