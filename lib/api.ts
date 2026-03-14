/**
 * Owe.ng — API helper: standard response builders
 */

import { NextResponse } from 'next/server'
import type { ApiSuccess, ApiError } from '@/types'

export function apiSuccess<T>(data: T, message?: string, status = 200): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ success: true, data, message }, { status })
}

export function apiError(error: string, status = 400, details?: unknown): NextResponse<ApiError> {
  return NextResponse.json({ success: false, error, details }, { status })
}

export function apiUnauthorized(): NextResponse<ApiError> {
  return apiError('You no dey logged in. Abeg login first.', 401)
}

export function apiNotFound(resource = 'Resource'): NextResponse<ApiError> {
  return apiError(`${resource} not found.`, 404)
}
