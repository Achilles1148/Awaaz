import { NextResponse } from "next/server";
import { resetDemo } from "@/lib/store";

/** Restores the demo data: illustrative Bengaluru problems with residents' trails and photos. */
export function POST() {
  resetDemo();
  return NextResponse.json({ ok: true });
}
