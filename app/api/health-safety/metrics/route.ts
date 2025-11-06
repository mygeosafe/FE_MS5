import { NextResponse } from 'next/server'
import { getSafetyMetrics } from '@/lib/db/queries/health-safety'

export async function GET() {
  try {
    const metrics = getSafetyMetrics()
    
    return NextResponse.json(metrics)
  } catch (error) {
    console.error('Error fetching safety metrics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch safety metrics' },
      { status: 500 }
    )
  }
}


