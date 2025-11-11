import { NextResponse } from "next/server";

const OPERATIONS_BASE =
  "https://generativelanguage.googleapis.com/v1beta/operations";

export async function GET(
  _request: Request,
  { params }: { params: { operationId: string } }
) {
  const apiKey =
    process.env.GOOGLE_VEO_API_KEY ??
    process.env.GOOGLE_API_KEY ??
    process.env.GOOGLE_AI_STUDIO_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: { message: "GOOGLE_VEO_API_KEY env var missing." } },
      { status: 500 }
    );
  }

  const operationId = decodeURIComponent(params.operationId);
  if (!operationId) {
    return NextResponse.json({ error: { message: "operationId is required" } }, { status: 400 });
  }

  const base =
    process.env.GOOGLE_VEO_OPERATIONS_ENDPOINT?.trim() ||
    OPERATIONS_BASE;

  const url = `${base}/${operationId}?key=${apiKey}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data?.error ?? { message: "Operation polling failed." } },
        { status: response.status }
      );
    }

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Unknown polling failure.";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}
