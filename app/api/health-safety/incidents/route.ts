import { NextResponse } from 'next/server'
import { getAllIncidents, getRecentIncidents, createIncident } from '@/lib/db/queries/health-safety'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const daysBack = parseInt(searchParams.get('daysBack') || '180')
    
    const incidents = getRecentIncidents(daysBack)
    
    return NextResponse.json(incidents)
  } catch (error) {
    console.error('Error fetching incidents:', error)
    return NextResponse.json(
      { error: 'Failed to fetch incidents' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    if (!body.title || !body.severity || !body.area || !body.status || !body.incident_date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }
    
    const incident = createIncident(body)
    
    return NextResponse.json(incident, { status: 201 })
  } catch (error) {
    console.error('Error creating incident:', error)
    return NextResponse.json(
      { error: 'Failed to create incident' },
      { status: 500 }
    )
  }
}


