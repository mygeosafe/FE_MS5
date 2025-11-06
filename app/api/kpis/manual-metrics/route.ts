import { NextResponse } from 'next/server'
import { getManualMetrics, getLatestManualMetrics, upsertManualMetrics } from '@/lib/db/queries/kpis'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')
    
    const metrics = date ? getManualMetrics(date) : getLatestManualMetrics()
    
    if (!metrics) {
      return NextResponse.json(
        { error: 'No metrics found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(metrics)
  } catch (error) {
    console.error('Error fetching manual metrics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch manual metrics' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    if (!body.metric_date) {
      return NextResponse.json(
        { error: 'metric_date is required' },
        { status: 400 }
      )
    }
    
    const metrics = upsertManualMetrics(body)
    
    return NextResponse.json(metrics)
  } catch (error) {
    console.error('Error upserting manual metrics:', error)
    return NextResponse.json(
      { error: 'Failed to update manual metrics' },
      { status: 500 }
    )
  }
}


