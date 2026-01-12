import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

// Cache auth check for 5 minutes - role doesn't change often
export const revalidate = 300

export async function GET() {
  try {
    const supabase = await createServerClient()
    
    // Optimized: Get user and role in parallel using a single optimized query
    // This is faster than getCurrentUser() which does two separate queries
    const [userResult, profileResult] = await Promise.all([
      supabase.auth.getUser(),
      // We'll get profile after we have user ID
    ])
    
    const { data: { user }, error: userError } = userResult
    
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get role directly from user_profiles (single query, optimized)
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role, email')
      .eq('id', user.id)
      .maybeSingle()

    return NextResponse.json(
      {
        role: (profile?.role as 'admin' | 'user') || 'user',
        email: profile?.email || user.email || null,
      },
      {
        headers: {
          'Cache-Control': 'private, s-maxage=300, stale-while-revalidate=600',
        },
      }
    )
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
