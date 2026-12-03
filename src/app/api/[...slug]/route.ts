import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// JSON 404 for unknown /api/* paths (same shape the Express `notFound` handler used).
const notFound = (request: NextRequest) =>
  NextResponse.json(
    {
      success: false,
      message: `Route ${request.method} ${request.nextUrl.pathname} not found`,
    },
    { status: 404 },
  );

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
