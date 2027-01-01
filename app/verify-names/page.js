"use client";
import { useEffect, useState } from "react";
export default function VerifyNames() {
  const [key, setKey] = useState(""); const [authed, setAuthed] = useState(false);
  const [text, setText] = useState(""); const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const [total, setTotal] = useState(0);
  useEffect(() => { const k = sessionStorage.getItem("protivas-admin-key"); if (k) { setKey(k); setAuthed(true); } }, []);
  async function check() {
    const regs = [...new Set(text.split(/[\s,;]+/).filter(Boolean))].slice(0, 50);
    if (!regs.length) return;
    setBusy(true); setMsg(""); setResults([]); setTotal(regs.length);
    for (const reg of regs) {
      try {
        const r = await fetch("/api/verify-names", { method: "POST", headers: { "Content-Type": "application/json", "x-admin-key": key }, body: JSON.stringify({ regs: [reg] }) });
        const d = await r.json();
        if (!r.ok) { setMsg(d.error || "Error"); setAuthed(false); break; }
        sessionStorage.setItem("protivas-admin-key", key); setAuthed(true);
        if (d.results?.[0]) setResults((prev) => [...prev, d.results[0]]);
      } catch { setResults((prev) => [...prev, { reg, name: "", source: "error" }]); }
    }
    setBusy(false);
  }
  return (
    <main><div className="wrap">
      <section className="card">
        <h2>Verify names</h2>
        <p className="hint">Paste registration numbers, one per line. Names will appear one by one.</p>
        {!authed && <label style={{ marginTop: 14 }}>Admin password
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Admin password" /></label>}
        <label style={{ marginTop: 14 }}>Registration numbers
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={"21223052045\n22216050355"} style={{ minHeight: 160, fontFamily: "monospace" }} /></label>
        <button onClick={check} disabled={busy || !key} style={{ marginTop: 14 }}>{busy ? `Checking ${results.length} / ${total}...` : "Check names"}</button>
        {total > 0 && (
          <div style={{ marginTop: 14 }}>
            <div className="hint"><b>{results.length} / {total}</b> done{busy ? " — loading..." : ""}</div>
            <div className="dept-bar" style={{ marginTop: 6 }}><i style={{ width: `${total ? (results.length / total) * 100 : 0}%` }} /></div>
          </div>
        )}
        {msg && <div className="msg err" style={{ marginTop: 12 }}>{msg}</div>}
        {results.length > 0 && (
          <table style={{ marginTop: 18 }}><thead><tr><th>Registration</th><th>Name</th><th>Father&apos;s name</th><th>Info</th></tr></thead>
            <tbody>{results.map((r) => (
              <tr key={r.reg} className="slide-in"><td>{r.reg}{r.roll ? <div className="sub">Roll: {r.roll}</div> : null}</td>
              <td><b>{r.name || "— not found —"}</b></td><td>{r.fatherName || "—"}</td>
              <td>{r.serial ? `Serial ${r.serial} • ${r.status}` : r.source}</td></tr>
            ))}</tbody></table>
        )}
      </section>
    </div></main>
  );
}
