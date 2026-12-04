// app/api/home/ct-stats/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";

export async function GET() {
  try {
    const attempts = await dbService.getCollection("attempts");
    const completed = attempts.filter((a) => a.status === "completed");

    const aspectAverages = {
      decomposition: 0,
      pattern_recognition: 0,
      abstraction: 0,
      algorithmic: 0,
    };

    if (completed.length > 0) {
      const counts = {
        decomposition: 0,
        pattern_recognition: 0,
        abstraction: 0,
        algorithmic: 0,
      };

      for (const att of completed) {
        const asp = att.aspect_scores || {};
        for (const k of Object.keys(aspectAverages)) {
          if (asp[k]?.percentage !== undefined) {
            aspectAverages[k] += asp[k].percentage;
            counts[k] += 1;
          }
        }
      }

      for (const k of Object.keys(aspectAverages)) {
        if (counts[k] > 0) {
          aspectAverages[k] = Math.round(aspectAverages[k] / counts[k]);
        }
      }
    }

    return NextResponse.json({
      totalCompleted: completed.length,
      aspectAverages,
    });
  } catch (error) {
    console.error("CT stats error:", error);
    return NextResponse.json(
      { error: "Gagal memuat statistik CT" },
      { status: 500 }
    );
  }
}
