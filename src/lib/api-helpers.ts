import { NextResponse } from "next/server";

/**
 * CORS headers for public API endpoints
 */
export const corsHeaders = {
  "Access-Control-Allow-Origin": process.env.FRONTEND_URL || "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

/**
 * Check if request is from admin (has authentication)
 * This can be enhanced with actual auth check
 */
export function isAdminRequest(request: Request): boolean {
  // Check for admin session cookie or auth header
  const cookies = request.headers.get("cookie") || "";
  const authHeader = request.headers.get("authorization");
  
  // Simple check - can be enhanced with proper session validation
  return cookies.includes("admin-session") || !!authHeader;
}

/**
 * Create a response with CORS headers
 */
export function corsResponse(data: any, status: number = 200) {
  return NextResponse.json(data, {
    status,
    headers: corsHeaders,
  });
}

/**
 * Handle OPTIONS request for CORS preflight
 */
export function handleOptions() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

/**
 * Helper to get CORS headers with dynamic origin support
 */
export const getCORSHeaders = (origin: string | null) => {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Auth-Admin",
  };

  // Allow requests from the frontend URL or localhost for development
  const allowedOrigins = process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : [];
  if (process.env.NODE_ENV === "development") {
    allowedOrigins.push("http://localhost:3001", "http://localhost:3000");
  }

  if (origin && allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  } else if (allowedOrigins.length > 0) {
    // Fallback to first allowed origin if specific origin not matched but some are configured
    headers["Access-Control-Allow-Origin"] = allowedOrigins[0];
  } else {
    // If no specific origins are configured, allow all in development, or none in production
    if (process.env.NODE_ENV === "development") {
      headers["Access-Control-Allow-Origin"] = "*";
    }
    // In production, if no FRONTEND_URL is set, no Access-Control-Allow-Origin header is sent,
    // which means same-origin policy applies by default.
  }

  return headers;
};

