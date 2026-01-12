import { NextRequest, NextResponse } from 'next/server'
import { getEquipmentById } from '@/app/actions/equipment'

// Cache API responses aggressively - client cache handles instant updates
export const revalidate = 300 // Revalidate every 5 minutes

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const equipment = await getEquipmentById(id)
    
    if (!equipment) {
      return NextResponse.json({ error: 'Equipment not found' }, { status: 404 })
    }
    
    // Aggressive caching with stale-while-revalidate for instant responses
    // Client cache provides instant updates, server cache is backup
    return NextResponse.json(equipment, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch equipment' },
      { status: 500 }
    )
  }
}
