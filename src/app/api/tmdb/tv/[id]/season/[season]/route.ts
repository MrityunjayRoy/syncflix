import { NextRequest, NextResponse } from "next/server";
import { getTvSeason } from "@/lib/tmdb";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string; season: string }> }
) {
  const { id, season } = await context.params;
  const seasonNum = parseInt(season, 10);

  if (Number.isNaN(seasonNum) || seasonNum < 0) {
    return NextResponse.json({ error: "Invalid season number" }, { status: 400 });
  }

  try {
    const data = await getTvSeason(id, seasonNum);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to load season",
      },
      { status: 500 }
    );
  }
}
