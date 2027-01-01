import { NextResponse } from "next/server";
import { isValidReg, examAttempts, parseResultFields, studentFromFields } from "../../../lib/lookup";
import { registrations, bump, verifyHistory } from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const NU_FORM = "https://results.nu.ac.bd/honours";

// Simple per-IP rate limit so the verify box cannot be used to sweep numbers.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

async function tryExam(reg, exam, year) {
  const g = await fetch(NU_FORM, { headers: { "User-Agent": UA }, cache: "no-store" });
  if (!g.ok) throw new Error("nu");
  const setCookie = typeof g.headers.getSetCookie === "function"
    ? g.headers.getSetCookie() : [g.headers.get("set-cookie") || ""];
  const cookie = setCookie.map((c) => c.split(";")[0].trim()).filter(Boolean).join("; ");
  const html = await g.text();
  const token = (html.match(/name="_token"\s+value="([^"]+)"/) || [])[1];
  const cap = html.match(/(\d+)\s*([+\-x×])\s*(\d+)\s*=/);
  if (!token || !cap) throw new Error("form");
  const a = +cap[1]; const b = +cap[3];
  const ans = cap[2] === "+" ? a + b : cap[2] === "-" ? a - b : a * b;
  const action = (html.match(/<form[^>]*action="([^"]+)"/) || [])[1] || NU_FORM;
  const body = new URLSearchParams({
    _token: token, examination_name: exam, year,
    examination_roll: "", registration_no: reg, captcha: String(ans),
  });
  const p = await fetch(action, {
    method: "POST",
    headers: {
      "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded",
      Referer: NU_FORM, ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body.toString(), cache: "no-store",
  });
  const page = await p.text();
  if (/No result found|not published|not available/i.test(page)) return null;
  return studentFromFields(parseResultFields(page), reg);
}

export async function GET(req) {
  const reg = (req.nextUrl.searchParams.get("reg") || "").trim();
  if (!isValidReg(reg)) {
    return NextResponse.json({ found: false, error: reg?.startsWith("01") ? "This looks like a mobile number. Please enter your NU registration number." : "Please enter a valid 11-digit registration number." }, { status: 400 });
  }
  const ip = req.headers.get("x-forwarded-for") || "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json({ found: false, error: "Too many attempts. Please try again after a few minutes." }, { status: 429 });
  }
  try {
    const col = await registrations();
    if (col) {
      const existing = await col.findOne({ regNumber: reg }, { projection: { _id: 1, serial: 1 } });
      if (existing) {
        return NextResponse.json({
          found: false, alreadyRegistered: true,
          error: `This registration number is already registered. Serial: ${existing.serial}`,
        });
      }
    }
  } catch { /* DB check is best-effort */ }

  try {
    const results = await Promise.allSettled(
      examAttempts(reg).map(({ exam, year }) => tryExam(reg, exam, year)),
    );
    for (const r of results) {
      if (r.status === "fulfilled" && r.value) {
        const s = r.value;
        if (!s.year) {
          return NextResponse.json({
            found: false,
            error: `Verified, but session ${s.session} is not eligible. Only 2nd-year (2023-24), 3rd-year (2022-23) and 4th-year (2021-22) BM College students can register.`,
          });
        }
        await bump("verifySuccess");
        try { const vh = await verifyHistory(); if (vh) await vh.updateOne({ regNumber: reg }, { $set: { regNumber: reg, name: s.name, college: s.college, department: s.department, session: s.session, year: s.year, lastAt: new Date() }, $inc: { count: 1 } }, { upsert: true }); } catch {}
        return NextResponse.json({ found: true, regNumber: reg, ...s });
      }
    }
    if (results.every((r) => r.status === "rejected")) throw new Error("nu");
    return NextResponse.json({ found: false, error: "No record found for this registration number. Please check and try again, or fill in manually below." });
  } catch {
    return NextResponse.json({ found: false, error: "Verification server is not responding. Please try again, or fill in manually below." }, { status: 502 });
  }
}
