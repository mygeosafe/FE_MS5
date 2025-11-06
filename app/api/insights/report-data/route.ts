import { NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db/connection'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const plantsParam = searchParams.get('plants') // comma-separated plant names
    const equipmentParam = searchParams.get('equipment') // comma-separated equipment names
    const dateStart = searchParams.get('dateStart')
    const dateEnd = searchParams.get('dateEnd')

    if (!plantsParam || !dateStart || !dateEnd) {
      return NextResponse.json(
        { error: 'Missing required parameters: plants, dateStart, dateEnd' },
        { status: 400 }
      )
    }

    const plants = plantsParam.split(',').map(p => p.trim())
    const equipment = equipmentParam ? equipmentParam.split(',').map(e => e.trim()) : []

    const db = getDatabase()

    // Build functional location filter
    const locationPrefixes = plants.map(plant => {
      if (plant.toLowerCase() === 'bread') return 'W1 /BP01/'
      if (plant.toLowerCase() === 'crumpet') return 'W1 /HP01/'
      return plant
    })

    // Build WHERE clause for functional locations
    const locationConditions = locationPrefixes.map(() => "functional_location LIKE '%' || ? || '%'").join(' OR ')
    
    // Build equipment filter if specified
    let equipmentCondition = ''
    if (equipment.length > 0) {
      equipmentCondition = ` AND (${equipment.map(() => "equipment LIKE '%' || ? || '%'").join(' OR ')})`
    }

    // Get maintenance records for the date range
    const maintenanceQuery = `
      SELECT 
        id,
        functional_location,
        equipment,
        work_order,
        order_header,
        engineer,
        breakdown_duration,
        date,
        time_start,
        activity_text,
        pm_activity
      FROM maintenance_records
      WHERE (${locationConditions})
        AND date BETWEEN ? AND ?
        ${equipmentCondition}
      ORDER BY date DESC, time_start DESC
    `

    const params = [...locationPrefixes, dateStart, dateEnd, ...equipment]
    const maintenanceRecords = db.prepare(maintenanceQuery).all(...params)

    // Calculate summary statistics
    const totalDowntime = maintenanceRecords.reduce((sum: number, record: any) => 
      sum + (record.breakdown_duration || 0), 0
    )

    // Group by equipment
    const equipmentBreakdown: Record<string, any> = {}
    maintenanceRecords.forEach((record: any) => {
      const equipmentName = record.equipment || 'Unknown'
      if (!equipmentBreakdown[equipmentName]) {
        equipmentBreakdown[equipmentName] = {
          equipment: equipmentName,
          totalDowntime: 0,
          eventCount: 0,
          events: []
        }
      }
      equipmentBreakdown[equipmentName].totalDowntime += record.breakdown_duration || 0
      equipmentBreakdown[equipmentName].eventCount += 1
      equipmentBreakdown[equipmentName].events.push({
        workOrder: record.work_order,
        issue: record.order_header,
        duration: record.breakdown_duration,
        date: record.date,
        time: record.time_start,
        engineer: record.engineer,
        activity: record.pm_activity
      })
    })

    // Sort equipment by total downtime
    const sortedEquipment = Object.values(equipmentBreakdown).sort((a: any, b: any) => 
      b.totalDowntime - a.totalDowntime
    )

    // Group by fault type
    const faultBreakdown: Record<string, any> = {}
    maintenanceRecords.forEach((record: any) => {
      const faultType = record.order_header || 'Unspecified'
      if (!faultBreakdown[faultType]) {
        faultBreakdown[faultType] = {
          fault: faultType,
          totalDowntime: 0,
          occurrences: 0
        }
      }
      faultBreakdown[faultType].totalDowntime += record.breakdown_duration || 0
      faultBreakdown[faultType].occurrences += 1
    })

    const sortedFaults = Object.values(faultBreakdown).sort((a: any, b: any) => 
      b.totalDowntime - a.totalDowntime
    )

    // Daily breakdown
    const dailyBreakdown: Record<string, number> = {}
    maintenanceRecords.forEach((record: any) => {
      const date = record.date
      if (!dailyBreakdown[date]) {
        dailyBreakdown[date] = 0
      }
      dailyBreakdown[date] += record.breakdown_duration || 0
    })

    // Calculate date range in days
    const start = new Date(dateStart)
    const end = new Date(dateEnd)
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1

    // Calculate availability (assuming 24/7 operation)
    const totalPossibleHours = daysDiff * 24 * plants.length
    const totalUptimeHours = totalPossibleHours - totalDowntime
    const availability = totalPossibleHours > 0 ? (totalUptimeHours / totalPossibleHours) * 100 : 0

    return NextResponse.json({
      summary: {
        plants,
        equipment: equipment.length > 0 ? equipment : ['All Equipment'],
        dateRange: { start: dateStart, end: dateEnd },
        totalDowntimeHours: totalDowntime,
        totalEvents: maintenanceRecords.length,
        availability: availability.toFixed(2),
        daysCovered: daysDiff
      },
      equipmentBreakdown: sortedEquipment,
      faultBreakdown: sortedFaults,
      dailyBreakdown,
      detailedRecords: maintenanceRecords
    })

  } catch (error) {
    console.error('Error generating report data:', error)
    return NextResponse.json(
      { error: 'Failed to generate report data' },
      { status: 500 }
    )
  }
}


