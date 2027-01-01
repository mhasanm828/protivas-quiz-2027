// Registration-number verification helpers (student's own number only).
// Returns name / father's name / session / department — never phone,
// photo, NID or contact details.

export function isValidReg(reg) {
  return /^\d{11}$/.test(String(reg || "").trim());
}

export function sessionFromReg(reg) {
  if (!isValidReg(reg)) return "";
  const y = 2000 + Number(String(reg).trim().slice(0, 2));
  if (y < 2015 || y > 2035) return "";
  return `${y}-${String(y + 1).slice(2)}`;
}

export function examAttempts(reg) {
  const session = sessionFromReg(reg);
  if (!session) return [];
  const start = Number(session.slice(0, 4));
  return [
    { exam: "2204", year: String(start + 4) },
    { exam: "2203", year: String(start + 3) },
    { exam: "2202", year: String(start + 2) },
    { exam: "2201", year: String(start + 1) },
  ];
}

export function parseResultFields(page) {
  const fields = {};
  const re = /<span class="text-muted small d-block">([^<]+)<\/span>\s*<span class="(?:fw-semibold|fw-bold)(?:\s+fs-6)?">\s*([^<]*?)\s*<\/span>/g;
  let m;
  while ((m = re.exec(page)) !== null) fields[m[1].trim()] = m[2].trim();
  return fields;
}

export function studentFromFields(fields, reg) {
  const name = fields["Name of Student"] || "";
  if (!name) return null;
  let session = fields["Session"] || sessionFromReg(reg);
  // NU returns session as "22-23"; normalise to "2022-23".
  if (/^\d{2}-\d{2}$/.test(session)) session = `20${session.slice(0, 2)}-${session.slice(3)}`;
  const start = Number(session.slice(0, 4));
  // Dec 2026: session 2021-22 is 4th year, 2022-23 is 3rd year.
  const year = start === 2021 ? "4th Year" : start === 2022 ? "3rd Year" : start === 2023 ? "3rd Year" : "";
  return {
    name,
    fatherName: fields["Father's Name"] || "",
    session,
    department: fields["Department"] || fields["Subject"] || "",
    college: fields["College"] || fields["College Name"] || "",
    year,
    roll: fields["Examination Roll"] || fields["Roll No"] || fields["Roll"] || "",
  };
}
