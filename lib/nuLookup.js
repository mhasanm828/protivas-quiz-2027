import { examAttempts, parseResultFields, studentFromFields } from "./lookup";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const NU_FORM = "https://results.nu.ac.bd/honours";

async function tryExam(reg, attempt) {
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
    _token: token, examination_name: String(attempt.exam), year: String(attempt.year),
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

export async function lookupStudent(reg) {
  const results = await Promise.allSettled(examAttempts(reg).map((attempt) => tryExam(reg, attempt)));
  for (const r of results) if (r.status === "fulfilled" && r.value) return r.value;
  if (results.every((r) => r.status === "rejected")) throw new Error("nu");
  return null;
}

export function isBmCollege(college) {
  return /b\.?\s*m\.?\s*college|brojomohun|1101/i.test(String(college || ""));
}
