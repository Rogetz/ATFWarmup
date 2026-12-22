import { type EmailOtpType } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { type NextRequest, NextResponse } from 'next/server'

/*****new code */

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const next = searchParams.get('next') ?? '/'

  const redirectTo = request.nextUrl.clone()
  redirectTo.pathname = next
  redirectTo.searchParams.delete('token_hash')
  redirectTo.searchParams.delete('type')
  redirectTo.searchParams.delete('next')

  if (!token_hash || !type) {
    redirectTo.pathname = '/login'
    redirectTo.searchParams.set('error', 'Missing verification token in link.')
    return NextResponse.redirect(redirectTo)
  }

  let response = NextResponse.redirect(redirectTo)

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            )
            response = NextResponse.redirect(redirectTo)
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    })

    if (error) {
      const errorRedirect = request.nextUrl.clone()
      errorRedirect.pathname = '/login'
      errorRedirect.searchParams.set('error', error.message)
      return NextResponse.redirect(errorRedirect)
    }

    return response
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Server error verifying link.'
    const errorRedirect = request.nextUrl.clone()
    errorRedirect.pathname = '/login'
    errorRedirect.searchParams.set('error', msg)
    return NextResponse.redirect(errorRedirect)
  }
}

/****---end of new code */

/*export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const next = searchParams.get('next') ?? '/'

  const redirectTo = request.nextUrl.clone()
  redirectTo.pathname = next
  redirectTo.searchParams.delete('token_hash')
  redirectTo.searchParams.delete('type')
  redirectTo.searchParams.delete('next')

  if (!token_hash || !type) {
    redirectTo.pathname = '/login'
    redirectTo.searchParams.set('error', 'Missing verification token in link.')
    return NextResponse.redirect(redirectTo)
  }

  let response = NextResponse.redirect(redirectTo)

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            )
            response = NextResponse.redirect(redirectTo)
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    })

    if (error) {
      const errorRedirect = request.nextUrl.clone()
      errorRedirect.pathname = '/login'
      errorRedirect.searchParams.set('error', error.message)
      return NextResponse.redirect(errorRedirect)
    }

    return response
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Server error verifying link.'
    const errorRedirect = request.nextUrl.clone()
    errorRedirect.pathname = '/login'
    errorRedirect.searchParams.set('error', msg)
    return NextResponse.redirect(errorRedirect)
  }
}*/
