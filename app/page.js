"use client";
import { useEffect, useState } from "react";
import { LOGO } from "../lib/logo";
import { DAILY_BMC_LOGO } from "../lib/dailyBmcLogo";
import { HERO_BG } from "../lib/heroBg";

const PHONES = ["01738417617", "01675991239", "01303612402"];

const QA = [
  ["Who can register?", "New 3rd-year (session 2023-24), old 3rd-year (session 2022-23) and 4th-year (session 2021-22) students of BM College (Government Brojomohun College, Barishal) can register for this quiz competition."],
  ["What are the prizes?", "1st prize Tk 2,000, 2nd prize Tk 1,500, 3rd prize Tk 1,000, and Tk 500 each for 4th to 10th place. Every participant also gets an attractive gift and snacks."],
  ["When and where will the quiz be held?", "The quiz will be held on Friday, 8 January 2027 at the Exam Building (পরীক্ষা ভবন), BM College. The exact time will be announced later in the participant group."],
  ["How do I register?", "First enter your NU registration number and tap Verify. Your name, father's name, session and department will fill in automatically. Then add your mobile number and submit."],
  ["My registration number is not verifying. What should I do?", "Check the 11-digit number and try again. If it still fails, use the manual form option or call the hotline 01738417617."],
  ["Is there any support for financially disadvantaged students?", "Yes. Protivas BCS Coaching Centre offers admission at a nominal fee for financially disadvantaged students. Contact the hotline for details."],
  ["Who is organising this competition?", "It is organised by Daily BMC and sponsored by Protivas BCS Coaching Centre, Barishal."],
];

export default function Home() {
  const [step, setStep] = useState(1);
  const [reg, setReg] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [manual, setManual] = useState(false);
  const [groupLink, setGroupLink] = useState("");
  const [visitors, setVisitors] = useState(null);
  const [result, setResult] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const [form, setForm] = useState({
    regNumber: "", name: "", fatherName: "", session: "", department: "",
    year: "3rd Year", college: "Government Brojomohun College, Barishal", mobile: "",
  });
  const [state, setState] = useState({ status: "", text: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > 430);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem("protivas-visit")) {
        sessionStorage.setItem("protivas-visit", "1");
        fetch("/api/track", { method: "POST" }).catch(() => {});
      }
    } catch { fetch("/api/track", { method: "POST" }).catch(() => {}); }
    fetch("/api/settings").then(r=>r.json()).then(d=>setVisitors(d.visitors ?? null)).catch(()=>{});
  }, []);

  useEffect(() => {
    
  }, []);

  const waText = encodeURIComponent(
    `Quiz Competition 2027 Registration\nRegistration: ${form.regNumber}\nName: ${form.name}\nFather: ${form.fatherName}\nDepartment: ${form.department}\nYear: ${form.year}\nSession: ${form.session}\nMobile: ${form.mobile}`
  );

  async function verify(e) {
    e.preventDefault();
    setVerifying(true); setState({ status: "", text: "" });
    try {
      const res = await fetch(`/api/verify?reg=${encodeURIComponent(reg.trim())}`);
      const data = await res.json();
      if (data.found) {
        setForm((f) => ({
          ...f, regNumber: data.regNumber, name: data.name, fatherName: data.fatherName,
          session: data.session, department: data.department, year: data.year,
          college: data.college || f.college,
        }));
        setVerified(true); setManual(false); setStep(2);
        setState({ status: "ok", text: "Verified successfully. Please check your information and add your mobile number." });
      } else {
        setState({ status: "err", text: data.error || "Verification failed." });
      }
    } catch {
      setState({ status: "err", text: "Connection problem. Please try again." });
    }
    setVerifying(false);
  }

  function goManual() {
    setManual(true); setVerified(false); setStep(2);
    setForm((f) => ({ ...f, regNumber: reg.trim() }));
    setState({ status: "", text: "" });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setState({ status: "", text: "" });
    try {
      const res = await fetch("/api/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, verified }),
      });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
        setStep(3);
        setState({ status: "ok", text: "" });
      } else setState({ status: "err", text: data.error || "Registration failed. Please try again." });
    } catch {
      setState({ status: "err", text: "Connection problem. Please try again." });
    }
    setBusy(false);
  }

  return (
    <main>
      <header className={`topbar ${showBar ? "show" : ""}`}>
        <a className="topbar-logos" href="#top" aria-label="Quiz Competition 2027">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt="Protivas" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={DAILY_BMC_LOGO} alt="Daily BMC" />
          <span>Quiz 2027</span>
        </a>
        <button type="button" className="menu-btn" aria-label="Menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "✕" : "☰"}</button>
        {menuOpen && (
          <nav className="topbar-menu" onClick={() => setMenuOpen(false)}>
            <a href="#register">📝 Register</a>
            <a href="#prizes">🏆 Prizes</a>
            <a href="#qa">❓ Q&amp;A</a>
            <a href="#contact">📞 Contact</a>
            <a href="https://www.facebook.com/TheDailyBMC" target="_blank" rel="noreferrer">👍 The Daily BMC on Facebook</a>
            <a href="https://www.facebook.com/profile.php?id=61571844814675" target="_blank" rel="noreferrer">🕊️ Protivas on Facebook</a>
          </nav>
        )}
      </header>
      <section className="hero" id="top" style={{ backgroundImage: `linear-gradient(135deg, rgba(11,61,145,.88), rgba(10,107,79,.82)), url(${HERO_BG})` }}>
        <div className="orb orb1" /><div className="orb orb2" /><div className="orb orb3" />
        <div className="hero-logos pop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-float" src={LOGO} alt="Protivas — Fly for your own dreams" />
          <span className="hero-x">×</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-float daily" src={DAILY_BMC_LOGO} alt="Daily BMC" />
        </div>
        <p className="pop presents">The Daily BMC Presents</p>
        <h1 className="pop">Quiz Competition <span className="year">2027</span></h1>
        <p className="pop hero-sub">In Association with: <b className="assoc">Protivas BCS Coaching Centre</b></p>
        <span className="tag pop">🎉 To Welcome the New Year</span>
        <div className="hero-pills pop">
          <span>🏆 Tk 2,000</span><span>📅 8 January 2027</span><span>🎓 New 3rd, Old 3rd &amp; 4th Year</span>
        </div>
        <div className="hero-actions pop">
          <a className="btn hero-btn" href="#register">Register Now ↓</a>
          <a className="btn hero-btn ghost-light" href="#qa">Q&amp;A</a>
        </div>
        
      </section>

      <div className="wrap">
        <section className="card pop" id="register">
          <h2>Register now</h2>
          <p className="only-note">🏫 <b>Only for BM College Students</b><br />🎓 Only for <b>New 3rd Year (2023-24), Old 3rd Year (2022-23) &amp; 4th Year (2021-22)</b> students of BM College • 📅 8 January 2027 • 📍 Exam Building (পরীক্ষা ভবন)</p>
          <div className="hl-boxes">
            <span className="hl gift">🎁 Gift &amp; Snacks for Every Participant</span>
            <span className="hl nominal">💚 Nominal-fee Protivas admission for disadvantaged students</span>
          </div>
          <div className="steps">
            <span className={step >= 1 ? "on" : ""}>1. Verify</span>
            <span className={step >= 2 ? "on" : ""}>2. Your info</span>
            <span className={step >= 3 ? "on" : ""}>3. Done</span>
          </div>

          {step === 1 && (
            <form onSubmit={verify}>
              <label>NU Registration Number
                <input required value={reg} onChange={(e) => setReg(e.target.value.replace(/\D/g, "").slice(0, 11))}
                  placeholder="11-digit registration number" inputMode="numeric" className="reg-input" />
              </label>
              <p className="hint">Enter your own registration number. Your name, father's name, session and department will fill in automatically. We will ask for your mobile number separately.</p>
              <button disabled={verifying || reg.length !== 11}>
                {verifying ? <span className="searching">Verifying<span className="dots"><i>.</i><i>.</i><i>.</i></span></span> : "Verify Registration Number"}
              </button>
              {state.text && <div className={`msg ${state.status}`}>{state.text}</div>}
              <button type="button" className="ghost" onClick={goManual}>Verification not working? Fill in manually</button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={submit} className="slide-in">
              {verified && <div className="msg ok">✓ Verified — information filled automatically. Please check it.</div>}
              {manual && <div className="msg err">Manual form — please write your information carefully.</div>}
              <label>Registration Number<input required value={form.regNumber} onChange={set("regNumber")} readOnly={verified} /></label>
              <label>Full Name<input required value={form.name} onChange={set("name")} readOnly={verified} placeholder="Your name" /></label>
              <label>Father's Name<input value={form.fatherName} onChange={set("fatherName")} readOnly={verified} placeholder="Father's name" /></label>
              <div className="grid2">
                <label>Session<input required value={form.session} onChange={set("session")} readOnly={verified} placeholder="2021-22" /></label>
                <label>Year
                  <select value={form.year} onChange={set("year")} disabled={verified}>
                    <option>3rd Year</option><option>4th Year</option>
                  </select>
                </label>
              </div>
              <label>Department<input required value={form.department} onChange={set("department")} readOnly={verified} placeholder="e.g. Marketing" /></label>
              <label>College<input required value={form.college} onChange={set("college")} readOnly={verified} /></label>
              <label>Mobile Number (WhatsApp)
                <input required value={form.mobile} onChange={set("mobile")} placeholder="01XXXXXXXXX" inputMode="tel" className="reg-input" />
              </label>
              <button disabled={busy}>{busy ? "Submitting..." : "Submit Registration"}</button>
              {state.text && <div className={`msg ${state.status}`}>{state.text}</div>}
              <button type="button" className="ghost" onClick={() => { setStep(1); setState({ status: "", text: "" }); }}>← Use a different registration number</button>
            </form>
          )}

          {step === 3 && (
            <div className="done slide-in">
              {result?.verified ? (
                <>
                  <div className="done-icon">🎉</div>
                  <h3>Thank You! Registration Approved ✅</h3>
                  <p className="serial-big">Serial: {result.serial}</p>
                  <p><b>{result.student?.name}</b> — {result.student?.department}, {result.student?.year} ({result.student?.session})</p>
                  <p>📅 Friday, 8 January 2027 • 📍 Exam Building (পরীক্ষা ভবন), BM College</p>
                  <p className="hint">Exact time will be announced in the participant group.</p>
                  {result?.groupLink
                    ? <a className="btn wa" target="_blank" rel="noreferrer" href={result.groupLink}>Join the Participant Group</a>
                    : <p className="hint">The participant group link will be sent to your mobile number soon.</p>}
                </>
              ) : (
                <>
                  <div className="done-icon">📝</div>
                  <h3>Thank You! Your application has been submitted.</h3>
                  <p className="serial-big">Serial: {result?.serial}</p>
                  <p className="hint">We will check your information and contact you on your mobile number.</p>
                </>
              )}
            </div>
          )}
        </section>

        <section className="prizes" id="prizes">
          <div className="prize pop"><span>🏆 1st Prize</span><b>Tk 2,000</b><span>Cash</span></div>
          <div className="prize pop"><span>🥈 2nd Prize</span><b>Tk 1,500</b><span>Cash</span></div>
          <div className="prize pop"><span>🥉 3rd Prize</span><b>Tk 1,000</b><span>Cash</span></div>
          <div className="prize pop"><span>🎁 4th–10th</span><b>Tk 500</b><span>Cash each</span></div>
        </section>

        <section className="card pop">
          <h2>What you get</h2>
          <ul>
            <li>Attractive gift and snacks for every participant</li>
            <li>Registration is open only for <b>2nd-year, 3rd-year and 4th-year</b> students of BM College</li>
            <li>Admission at a nominal fee at Protivas Coaching Centre for financially disadvantaged students</li>
          </ul>
        </section>

        <section className="card pop">
          <h2>📌 Important Notes</h2>
          <ol className="notes">
            <li>Registration is open <b>only for 2nd-year, 3rd-year and 4th-year students</b> of Government Brojomohun College, Barishal.</li>
            <li>Every participant will receive an <b>attractive gift and snacks</b>.</li>
            <li>Financially disadvantaged students can get admission at <b>Protivas Coaching Centre at a nominal fee</b> — contact the hotline for details.</li>
          </ol>
        </section>

        <section className="card pop" id="contact">
          <h2>Contact</h2>
          <p className="hint">Questions about registration, prizes or the competition? Call or message us — we are happy to help.</p>
          <div className="contact-grid">
            {PHONES.slice(0, 2).map((p, i) => (
              <div className={`contact-card ${i === 0 ? "hotline" : ""}`} key={p}>
                <span className="contact-icon">📞</span>
                <b>{i === 0 ? "Hotline — Call" : "Support — Call"}</b>
                <a className="contact-number" href={`tel:+88${p}`}>{p}</a>
                <div className="contact-actions">
                  <a className="btn call-btn" href={`tel:+88${p}`}>📞 Call Now</a>
                </div>
              </div>
            ))}
            <div className="contact-card">
              <span className="contact-icon">💬</span>
              <b>WhatsApp</b>
              <a className="contact-number" href={`https://wa.me/88${PHONES[2]}`}>{PHONES[2]}</a>
              <div className="contact-actions">
                <a className="btn wa" href={`https://wa.me/88${PHONES[2]}`}>💬 Chat on WhatsApp</a>
              </div>
            </div>
          </div>
          <div className="contact-orgs">
            <a target="_blank" rel="noreferrer" href="https://www.facebook.com/TheDailyBMC">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={DAILY_BMC_LOGO} alt="The Daily BMC" /><span><b>The Daily BMC</b><small>Organiser • Follow on Facebook</small></span>
            </a>
            <a target="_blank" rel="noreferrer" href="https://www.facebook.com/profile.php?id=61571844814675">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO} alt="Protivas BCS Coaching Centre" /><span><b>Protivas BCS Coaching Centre</b><small>Sponsor • Khan Manjil (Anirban Cadet Coaching Lane), Baidya Para, Barishal 8200</small></span>
            </a>
          </div>
        </section>

        <section className="card pop" id="qa">
          <h2>Q&amp;A — BM College Students</h2>
          {QA.map(([q, a]) => (
            <details key={q} className="qa">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </div>
      <a className="wa-float" aria-label="Chat on WhatsApp" href={`https://wa.me/88${PHONES[2]}`}>💬</a>
      <footer>
        <div className="footer-pages">
          <a target="_blank" rel="noreferrer" href="https://www.facebook.com/TheDailyBMC">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={DAILY_BMC_LOGO} alt="The Daily BMC" />
            <b>The Daily BMC</b><small>Organiser</small>
          </a>
          <a target="_blank" rel="noreferrer" href="https://www.facebook.com/profile.php?id=61571844814675">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="Protivas BCS Coaching Centre" />
            <b>Protivas BCS Coaching Centre</b><small>Sponsor • Baidya Para, Barishal</small>
          </a>
        </div>
        {visitors !== null && <div className="visitor-count">👀 Total Visitors: {visitors.toLocaleString()}</div>}
        <div className="dev-credit">Developed by <a target="_blank" rel="noreferrer" href="https://www.facebook.com/mdhasanmahmudbmc">Md Hasan Mahmud</a></div>
      </footer>
    </main>
  );
}
