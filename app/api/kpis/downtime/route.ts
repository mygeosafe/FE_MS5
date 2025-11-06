import { NextResponse } from 'next/server'
import { getPlantDowntime, getDowntimeHistory, getDowntimeBreakdown } from '@/lib/db/queries/kpis'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const plant = searchParams.get('plant') // 'bread' or 'crumpet'
    const hoursBack = parseInt(searchParams.get('hoursBack') || '24')
    const history = searchParams.get('history') === 'true'
    const breakdown = searchParams.get('breakdown') === 'true'
    
    // Determine functional location prefix
    let prefix = ''
    if (plant === 'bread') {
      prefix = 'W1 /BP01/'
    } else if (plant === 'crumpet') {
      prefix = 'W1 /HP01/'
    } else {
      return NextResponse.json(
        { error: 'Invalid plant parameter. Use "bread" or "crumpet"' },
        { status: 400 }
      )
    }
    
    // Return breakdown details if requested
    if (breakdown) {
      const details = getDowntimeBreakdown(prefix, hoursBack)
      return NextResponse.json(details)
    }
    
    // Return history if requested
    if (history) {
      const daysBack = Math.ceil(hoursBack / 24)
      const historyData = getDowntimeHistory(prefix, daysBack)
      return NextResponse.json(historyData)
    }
    
    // Return single downtime value
    const downtime = getPlantDowntime(prefix, hoursBack)
    
    return NextResponse.json({ 
      plant,
      downtime_minutes: downtime,
      hours_back: hoursBack
    })
  } catch (error) {
    console.error('Error fetching downtime:', error)
    return NextResponse.json(
      { error: 'Failed to fetch downtime' },
      { status: 500 }
    )
  }
}


