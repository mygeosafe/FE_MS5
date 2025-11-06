import { NextResponse } from 'next/server'
import { getAllPlantsWithEfficiency } from '@/lib/db/queries/plants'

export async function GET() {
  try {
    const plants = getAllPlantsWithEfficiency()
    return NextResponse.json(plants)
  } catch (error) {
    console.error('Error fetching plants:', error)
    return NextResponse.json(
      { error: 'Failed to fetch plants' },
      { status: 500 }
    )
  }
}


