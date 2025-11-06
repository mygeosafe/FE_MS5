import { NextResponse } from 'next/server'
import { countZM03s } from '@/lib/db/queries/kpis'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const hoursBack = parseInt(searchParams.get('hoursBack') || '24')
    
    const count = countZM03s(hoursBack)
    
    return NextResponse.json({ 
      count,
      hours_back: hoursBack
    })
  } catch (error) {
    console.error('Error fetching ZM03 count:', error)
    return NextResponse.json(
      { error: 'Failed to fetch ZM03 count' },
      { status: 500 }
    )
  }
}


