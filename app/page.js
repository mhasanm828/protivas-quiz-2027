"use client";
import { useState } from "react";
import { LOGO } from "../lib/logo";

const PHONES = ["01738417617", "01675991239", "01303612402"];

const QA = [
  ["Who can register?", "Only 3rd-year and 4th-year students of BM College (Government Brojomohun College, Barishal) can register for this quiz competition."],
  ["What are the prizes?", "1st prize Tk 2,000, 2nd prize Tk 1,500, 3rd prize Tk 1,000, and Tk 500 each for 4th to 10th place. Every participant also gets an attractive gift and snacks."],
  ["When and where will the quiz be held?", "The date, time and venue will be announced soon on this page. Please keep your mobile number active so we can inform you."],
  ["How do I register?", "Fill in the registration form above with your name, mobile number, college, department, year and session, then submit. You can also send the same information on WhatsApp using the green button."],
  ["I registered with the wrong mobile number. What should I do?", "Call the hotline 01738417617 and tell us your correct number so we can update your registration."],
  ["Is there any support for financially disadvantaged students?", "Yes. Protivas BCS Coaching Centre offers admission at a nominal fee for financially disadvantaged students. Contact the hotline for details."],
  ["Who is organising this competition?", "It is organised by Daily BMC and sponsored by Protivas BCS Coaching Centre, Barishal."],
];

export default function Home() {
  const [form, setForm] = useState({ name: "", mobile: "", college: "Government Brojomohun College, Barishal", department: "", year: "3rd Year", session: "" });
  const [state, setState] = useState({ status: "", text: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const waText = encodeURIComponent(
    `Quiz Competition 2027 Registration\nName: ${form.name}\nMobile: ${form.mobile}\nCollege: ${form.college}\nDepartment: ${form.department}\nYear: ${form.year}\nSession: ${form.session}`
  );

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setState({ status: "", text: "" });
    try {
      const res = await fetch("/api/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) setState({ status: "ok", text: `Registration successful. Your serial number: ${data.serial}` });
      else setState({ status: "err", text: data.error || "Registration failed. Please send your information using the WhatsApp button below." });
    } catch {
      setState({ status: "err", text: "Connection problem. Please send your information using the WhatsApp button below." });
    }
    setBusy(false);
  }

  return (
    <main>
      <section className="hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="Protivas — Fly for your own dreams" />
        <br /><span className="tag">To welcome the New Year</span>
        <h1>Quiz Competition 2027</h1>
        <p>Organised by <b>Daily BMC</b></p>
        <p>Sponsored by <b>Protivas BCS Coaching Centre</b>, Barishal</p>
        <p>For BM College students — date, time and venue will be announced soon</p>
      </section>

      <div className="wrap">
        <section className="prizes">
          <div className="prize"><span>1st Prize</span><b>Tk 2,000</b><span>Cash</span></div>
          <div className="prize"><span>2nd Prize</span><b>Tk 1,500</b><span>Cash</span></div>
          <div className="prize"><span>3rd Prize</span><b>Tk 1,000</b><span>Cash</span></div>
          <div className="prize"><span>4th–10th</span><b>Tk 500</b><span>Cash each</span></div>
        </section>

        <section className="card">
          <h2>What you get</h2>
          <ul>
            <li>Attractive gift and snacks for every participant</li>
            <li>Registration is open only for <b>3rd-year and 4th-year</b> students of BM College</li>
            <li>Admission at a nominal fee at Protivas Coaching Centre for financially disadvantaged students</li>
          </ul>
        </section>

        <section className="card" id="register">
          <h2>Register now</h2>
          <form onSubmit={submit}>
            <label>Full name<input required value={form.name} onChange={set("name")} placeholder="Your name" /></label>
            <label>Mobile number<input required value={form.mobile} onChange={set("mobile")} placeholder="01XXXXXXXXX" inputMode="tel" /></label>
            <label>College<input required value={form.college} onChange={set("college")} /></label>
            <label>Department<input required value={form.department} onChange={set("department")} placeholder="e.g. Marketing" /></label>
            <label>Year
              <select value={form.year} onChange={set("year")}>
                <option>3rd Year</option><option>4th Year</option>
              </select>
            </label>
            <label>Session<input value={form.session} onChange={set("session")} placeholder="e.g. 2021-22" /></label>
            <button disabled={busy}>{busy ? "Submitting..." : "Submit registration"}</button>
            {state.text && <div className={`msg ${state.status}`}>{state.text}</div>}
            <a className="btn wa" target="_blank" rel="noreferrer" href={`https://wa.me/88${PHONES[0]}?text=${waText}`}>Send on WhatsApp</a>
          </form>
        </section>

        <section className="card">
          <h2>Contact</h2>
          <div className="phones">
            {PHONES.map((p, i) => (
              <a key={p} href={`tel:+88${p}`}>{p}{i === 0 ? " (Hotline)" : ""}</a>
            ))}
          </div>
        </section>

        <section className="card" id="qa">
          <h2>Q&amp;A — BM College Students</h2>
          {QA.map(([q, a]) => (
            <details key={q} className="qa">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </div>
      <footer>Protivas — Fly for your own dreams<br />Organised by Daily BMC • Sponsored by Protivas BCS Coaching Centre, Barishal</footer>
    </main>
  );
}
