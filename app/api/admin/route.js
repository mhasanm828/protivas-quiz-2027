import { NextResponse } from "next/server";
import { registrations, settings, stats } from "../../../lib/db";

export const dynamic = "force-dynamic";

function authorised(req) {
  const key = req.headers.get("x-admin-key") || req.nextUrl.searchParams.get("key") || "";
  return Boolean(process.env.ADMIN_PASSWORD) && key === process.env.ADMIN_PASSWORD;
}

export async function GET(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const col = await registrations();
  if (!col) return NextResponse.json({ rows: [], error: "MONGODB_URI is not set." });
  const rows = await col.find({}).sort({ serial: 1 }).toArray();
  const setCol = await settings();
  const doc = setCol ? await setCol.findOne({ _id: "main" }) : null;
  const statCol = await stats();
  const st = statCol ? await statCol.findOne({ _id: "main" }) : null;
  const today = new Date().toISOString().slice(0, 10);
  return NextResponse.json({
    stats: {
      visits: st?.visits || 0,
      verifyAttempts: st?.verifyAttempts || 0,
      verifySuccess: st?.verifySuccess || 0,
      todayVisits: st?.daily?.[today]?.visits || 0,
      todayVerify: st?.daily?.[today]?.verifyAttempts || 0,
    },
    groupLink: doc?.groupLink || "",
    groupMessage: doc?.groupMessage || "",
    teamCode: doc?.teamCode || "",
    rows: rows.map((r) => ({
      serial: r.serial, regNumber: r.regNumber || "", name: r.name, fatherName: r.fatherName || "",
      mobile: r.mobile, college: r.college, department: r.department, year: r.year,
      session: r.session, verified: Boolean(r.verified), status: r.status || "pending",
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : "",
    })),
  });
}

export async function DELETE(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const { serial } = await req.json().catch(() => ({}));
  const col = await registrations();
  if (!col) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
  await col.deleteOne({ serial: Number(serial) });
  return NextResponse.json({ ok: true });
}

export async function POST(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const groupLink = String(body.groupLink || "").trim();
  const groupMessage = String(body.groupMessage || "").trim();
  const teamCode = String(body.teamCode || "").trim();
  if (groupLink && !/^https:\/\//.test(groupLink)) {
    return NextResponse.json({ error: "Group link must start with https://" }, { status: 400 });
  }
  const col = await settings();
  if (!col) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
  await col.updateOne(
    { _id: "main" },
    { $set: { groupLink, groupMessage, teamCode, updatedAt: new Date() } },
    { upsert: true },
  );
  return NextResponse.json({ ok: true, groupLink, groupMessage });
}

export async function PATCH(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const { serial, status } = await req.json().catch(() => ({}));
  if (!["pending", "approved", "rejected"].includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }
  const col = await registrations();
  if (!col) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
  await col.updateOne({ serial: Number(serial) }, { $set: { status, statusAt: new Date() } });
  return NextResponse.json({ ok: true, serial: Number(serial), status });
}
