import { NextRequest, NextResponse } from 'next/server'
import { getEquipmentById } from '@/app/actions/equipment'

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
    
    return NextResponse.json(equipment)
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch equipment' },
      { status: 500 }
    )
  }
}
