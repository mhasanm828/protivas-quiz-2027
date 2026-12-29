import { NextResponse } from "next/server";
import { registrations, settings, stats, bump } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const { code } = await req.json().catch(() => ({}));
  await bump("teamLoginAttempts");
  const setCol = await settings();
  const doc = setCol ? await setCol.findOne({ _id: "main" }) : null;
  if (!doc?.teamCode) return NextResponse.json({ error: "Team access is not set up yet. Ask the admin to set a team code." }, { status: 403 });
  if (!code || code !== doc.teamCode) { await bump("teamLoginFail"); return NextResponse.json({ error: "Wrong team code." }, { status: 401 }); }
  await bump("teamLoginSuccess");
  const col = await registrations();
  const rows = col ? await col.find({ status: "approved" }).sort({ serial: 1 }).toArray() : [];
  const all = col ? await col.countDocuments({}) : 0;
  const statCol = await stats();
  const st = statCol ? await statCol.findOne({ _id: "main" }) : null;
  const dept = {};
  rows.forEach((r) => { dept[r.department || "Unknown"] = (dept[r.department || "Unknown"] || 0) + 1; });
  return NextResponse.json({
    stats: {
      visits: st?.visits || 0,
      verifyAttempts: st?.verifyAttempts || 0,
      totalRegistrations: all,
      approved: rows.length,
      thirdYear: rows.filter((r) => r.year === "3rd Year").length,
      fourthYear: rows.filter((r) => r.year === "4th Year").length,
    },
    deptStats: Object.entries(dept).sort((a, b) => b[1] - a[1]),
    rows: rows.map((r) => ({
      serial: r.serial, name: r.name, department: r.department,
      year: r.year, session: r.session,
    })),
  });
}
