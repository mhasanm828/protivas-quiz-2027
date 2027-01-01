"use client";
import { useEffect, useState } from "react";
export default function VerifyNames() {
  const [key, setKey] = useState(""); const [authed, setAuthed] = useState(false);
  const [text, setText] = useState(""); const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  useEffect(() => { const k = sessionStorage.getItem("protivas-admin-key"); if (k) { setKey(k); setAuthed(true); } }, []);
  async function check() {
    const regs = text.split(/[\s,;]+/).filter(Boolean);
    if (!regs.length) return;
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/verify-names", { method: "POST", headers: { "Content-Type": "application/json", "x-admin-key": key }, body: JSON.stringify({ regs }) });
      const d = await r.json();
      if (!r.ok) { setMsg(d.error || "Error"); setAuthed(false); }
      else { sessionStorage.setItem("protivas-admin-key", key); setAuthed(true); setResults(d.results || []); }
    } catch { setMsg("Network error. Try again."); }
    setBusy(false);
  }
  return (
    <main><div className="wrap">
      <section className="card">
        <h2>Verify names</h2>
        <p className="hint">Paste registration numbers, one per line. You will see the name for each number.</p>
        {!authed && <label style={{ marginTop: 14 }}>Admin password
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Admin password" /></label>}
        <label style={{ marginTop: 14 }}>Registration numbers
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={"21223052045\n22216050355"} style={{ minHeight: 160, fontFamily: "monospace" }} /></label>
        <button onClick={check} disabled={busy || !key} style={{ marginTop: 14 }}>{busy ? "Checking..." : "Check names"}</button>
        {msg && <div className="msg err" style={{ marginTop: 12 }}>{msg}</div>}
        {results.length > 0 && (
          <table style={{ marginTop: 18 }}><thead><tr><th>Registration</th><th>Name</th><th>Info</th></tr></thead>
            <tbody>{results.map((r) => (
              <tr key={r.reg}><td>{r.reg}</td><td><b>{r.name || "— not found —"}</b></td>
              <td>{r.serial ? `Serial ${r.serial} • ${r.status}` : r.source}</td></tr>
            ))}</tbody></table>
        )}
      </section>
    </div></main>
  );
}
