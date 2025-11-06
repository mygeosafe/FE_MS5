import { getDatabase } from './connection'

/**
 * Seed script to migrate hardcoded bread/crumpet plant data to the new machine config system
 * Run with: npx tsx lib/db/seed-machine-config.ts
 */

interface MachineData {
  name: string
  functionalLocation: string
}

const breadPlantAreas = {
  'Mixing Area': [
    { name: 'Mixer 1', functionalLocation: 'MX-01' },
    { name: 'Mixer 2', functionalLocation: 'MX-02' },
    { name: 'Mixer 3', functionalLocation: 'MX-03' },
  ],
  'Baking Area': [
    { name: 'Oven 1', functionalLocation: 'BK-01' },
    { name: 'Oven 2', functionalLocation: 'BK-02' },
    { name: 'Oven 3', functionalLocation: 'BK-03' },
  ],
  'Packaging Area': [
    { name: 'Packer 1', functionalLocation: 'PK-01' },
    { name: 'Packer 2', functionalLocation: 'PK-02' },
    { name: 'Packer 3', functionalLocation: 'PK-03' },
  ],
}

const crumpetPlantAreas = {
  'Mixing Area': [
    { name: 'Mixer 1', functionalLocation: 'CM-01' },
    { name: 'Mixer 2', functionalLocation: 'CM-02' },
  ],
  'Cooking Area': [
    { name: 'Griddle 1', functionalLocation: 'CK-01' },
    { name: 'Griddle 2', functionalLocation: 'CK-02' },
  ],
  'Packaging Area': [
    { name: 'Packer 1', functionalLocation: 'CP-01' },
    { name: 'Packer 2', functionalLocation: 'CP-02' },
  ],
}

async function seedMachineConfig() {
  const db = getDatabase()

  console.log('Starting machine configuration seed...')

  try {
    // Get plants
    const breadPlant = db.prepare('SELECT id FROM plants WHERE name = ?').get('Bread Plant') as { id: number } | undefined
    const crumpetPlant = db.prepare('SELECT id FROM plants WHERE name = ?').get('Crumpet Plant') as { id: number } | undefined

    if (!breadPlant || !crumpetPlant) {
      console.log('Plants not found. Creating plants...')
      
      // Create plants if they don't exist
      if (!breadPlant) {
        db.prepare(`
          INSERT INTO plants (name, functional_location_prefix)
          VALUES ('Bread Plant', 'BREAD')
        `).run()
      }
      
      if (!crumpetPlant) {
        db.prepare(`
          INSERT INTO plants (name, functional_location_prefix)
          VALUES ('Crumpet Plant', 'CRUMPET')
        `).run()
      }
    }

    // Re-fetch plants
    const breadPlantId = (db.prepare('SELECT id FROM plants WHERE name = ?').get('Bread Plant') as { id: number }).id
    const crumpetPlantId = (db.prepare('SELECT id FROM plants WHERE name = ?').get('Crumpet Plant') as { id: number }).id

    // Get default PLC (assuming first one)
    const defaultPlc = db.prepare('SELECT id FROM plcs ORDER BY id LIMIT 1').get() as { id: number } | undefined
    const plcId = defaultPlc?.id || 1

    // Function to seed plant areas and machines
    function seedPlant(plantId: number, plantName: string, areasData: Record<string, MachineData[]>) {
      console.log(`\nSeeding ${plantName}...`)

      for (const [areaName, machines] of Object.entries(areasData)) {
        console.log(`  Creating area: ${areaName}`)

        // Check if area already exists
        const existingArea = db.prepare(`
          SELECT id FROM plant_areas WHERE plant_id = ? AND name = ?
        `).get(plantId, areaName) as { id: number } | undefined

        let areaId: number

        if (existingArea) {
          areaId = existingArea.id
          console.log(`    Area already exists (ID: ${areaId})`)
        } else {
          // Create area
          const areaResult = db.prepare(`
            INSERT INTO plant_areas (plant_id, name, display_order)
            VALUES (?, ?, ?)
          `).run(plantId, areaName, 0)
          areaId = areaResult.lastInsertRowid as number
          console.log(`    Created area (ID: ${areaId})`)
        }

        // Create machines for this area
        let displayOrder = 0
        for (const machine of machines) {
          console.log(`    Creating machine: ${machine.name}`)

          // Check if machine config already exists
          const existingMachine = db.prepare(`
            SELECT id FROM machine_configs WHERE machine_name = ?
          `).get(machine.name) as { id: number } | undefined

          let machineConfigId: number

          if (existingMachine) {
            machineConfigId = existingMachine.id
            console.log(`      Machine config already exists (ID: ${machineConfigId})`)
          } else {
            // Create machine config
            const machineResult = db.prepare(`
              INSERT INTO machine_configs (machine_name, plc_id, enabled)
              VALUES (?, ?, 1)
            `).run(machine.name, plcId)
            machineConfigId = machineResult.lastInsertRowid as number
            console.log(`      Created machine config (ID: ${machineConfigId})`)
          }

          // Create or update machine display config
          const existingDisplayConfig = db.prepare(`
            SELECT id FROM machine_display_configs WHERE machine_config_id = ?
          `).get(machineConfigId) as { id: number } | undefined

          if (!existingDisplayConfig) {
            db.prepare(`
              INSERT INTO machine_display_configs (
                machine_config_id, name, functional_location
              ) VALUES (?, ?, ?)
            `).run(machineConfigId, machine.name, machine.functionalLocation)
            console.log(`      Created display config`)
          }

          // Link machine to area
          const existingLink = db.prepare(`
            SELECT id FROM area_machines 
            WHERE plant_area_id = ? AND machine_config_id = ?
          `).get(areaId, machineConfigId) as { id: number } | undefined

          if (!existingLink) {
            db.prepare(`
              INSERT INTO area_machines (plant_area_id, machine_config_id, display_order)
              VALUES (?, ?, ?)
            `).run(areaId, machineConfigId, displayOrder++)
            console.log(`      Linked to area`)
          }

          // Create default PM tracking
          const existingPM = db.prepare(`
            SELECT id FROM pm_tracking WHERE machine_config_id = ?
          `).get(machineConfigId) as { id: number } | undefined

          if (!existingPM) {
            db.prepare(`
              INSERT INTO pm_tracking (
                machine_config_id, 
                maintenance_interval_days,
                last_maintenance_date
              ) VALUES (?, 7, date('now', '-' || (? % 7) || ' days'))
            `).run(machineConfigId, displayOrder)
            console.log(`      Created PM tracking`)
          }
        }
      }
    }

    // Seed both plants
    seedPlant(breadPlantId, 'Bread Plant', breadPlantAreas)
    seedPlant(crumpetPlantId, 'Crumpet Plant', crumpetPlantAreas)

    console.log('\n✅ Machine configuration seed completed successfully!')
  } catch (error) {
    console.error('❌ Error seeding machine configuration:', error)
    throw error
  }
}

// Run if executed directly
if (require.main === module) {
  seedMachineConfig()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}

export { seedMachineConfig }

