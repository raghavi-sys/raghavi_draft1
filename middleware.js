// middleware.js — Next.js Edge Middleware
// Protects /api/qa/* and /api/chat/* routes with JWT auth check.
// Public routes: /api/auth/*, /api/college/*, /api/mentors

import { NextResponse } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-neon-key-1337';

// Routes that require a valid JWT token
const PROTECTED_PREFIXES = [
  '/api/qa',
  '/api/chat',
  '/api/notifications',
];

// Routes that are explicitly public (no auth needed)
const PUBLIC_PREFIXES = [
  '/api/auth',
  '/api/college',
  '/api/mentors',
];

function extractToken(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  // Also check cookie as fallback
  const cookieToken = request.cookies.get('sce_token')?.value;
  return cookieToken || null;
}

// Lightweight JWT verification without crypto — decode + verify signature
// We use the Web Crypto API available in Edge Runtime
async function verifyJWT(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));

    // Check expiry
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;

    // Verify HMAC-SHA256 signature using Web Crypto
    const encoder = new TextEncoder();
    const keyData = encoder.encode(JWT_SECRET);
    const key = await crypto.subtle.importKey(
      'raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']
    );

    const signedData = encoder.encode(`${parts[0]}.${parts[1]}`);
    const signatureBytes = Uint8Array.from(
      atob(parts[2].replace(/-/g, '+').replace(/_/g, '/')),
      c => c.charCodeAt(0)
    );

    const valid = await crypto.subtle.verify('HMAC', key, signatureBytes, signedData);
    return valid ? payload : null;
  } catch {
    return null;
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Check if this is a protected route
  const needsAuth = PROTECTED_PREFIXES.some(p => pathname.startsWith(p));
  if (!needsAuth) return NextResponse.next();

  const token = extractToken(request);
  if (!token) {
    return new NextResponse(
      JSON.stringify({ error: 'Authentication required' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const payload = await verifyJWT(token);
  if (!payload) {
    return new NextResponse(
      JSON.stringify({ error: 'Token invalid or expired' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Pass user_id in a header so API routes can read it if needed
  const headers = new Headers(request.headers);
  headers.set('x-user-id', String(payload.user_id));

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    '/api/qa/:path*',
    '/api/chat/:path*',
    '/api/notifications/:path*',
  ],
};
