"use client";
import { useEffect, useRef, useState } from "react";
import { supabase, type Settings } from "@/lib/supabase";

const TZ = "Asia/Kolkata";
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...o }).format(d);

function Flourish() {
  return (<svg className="flourish" viewBox="0 0 200 24" aria-hidden="true"><path d="M5 12h75M120 12h75" stroke="#C6A56B" strokeWidth=".8"/><g fill="#D8A7B1"><ellipse cx="100" cy="6" rx="4" ry="6"/><ellipse cx="100" cy="18" rx="4" ry="6"/><ellipse cx="94" cy="12" rx="6" ry="4"/><ellipse cx="106" cy="12" rx="6" ry="4"/></g><circle cx="100" cy="12" r="2.4" fill="#C6A56B"/></svg>);
}

function Countdown({ target }: { target: Date }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now === null) return <div className="count" style={{ minHeight: 96 }} />;
  const ms = target.getTime() - now;
  if (ms <= 0) return <p className="lead">The celebration has begun.</p>;
  const p = (n: number) => String(n).padStart(2, "0");
  const s = Math.floor(ms / 1000);
  const parts: [string, number][] = [["Days", Math.floor(s / 86400)], ["Hours", Math.floor(s / 3600) % 24], ["Minutes", Math.floor(s / 60) % 60], ["Seconds", s % 60]];
  return (<div className="count" role="timer" aria-label="Time until the Nikah">{parts.map(([l, v]) => (<div key={l}><b>{l === "Days" ? v : p(v)}</b><span>{l}</span></div>))}</div>);
}

const ERR: Record<string, string> = {
  RSVP_CLOSED: "RSVP submissions for this event are now closed.",
  INVALID_NAME: "Please enter your name.", INVALID_COUNT: "Please enter a whole number of 1 or more.",
  INVALID_MOBILE: "That mobile number looks too short. You can also leave it blank.",
  RATE_LIMITED: "Many responses are arriving right now. Please try again in a minute.",
};

function Rsvp({ open }: { open: boolean }) {
  const [attending, setAttending] = useState<boolean | null>(null);
  const [name, setName] = useState(""); const [count, setCount] = useState("1");
  const [mobile, setMobile] = useState(""); const [msg, setMsg] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | boolean>(null);

  if (!open) return <p className="lead">Thank you for your love and support. RSVP submissions for this event are now closed.</p>;
  if (done !== null) return (
    <div className="thanks" role="status">
      <Flourish />
      <p className="lead">{done ? "Thank you for confirming! We are delighted that you will be celebrating this special day with us. Your presence means so much." : "Thank you for letting us know. We appreciate your love and blessings and will keep you in our hearts."}</p>
      <a className="btn ghost" href="#top">Back to the invitation</a>
    </div>);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (busy) return; setErr("");
    if (!name.trim()) return setErr(ERR.INVALID_NAME);
    if (attending === null) return setErr("Please tell us whether you will attend.");
    const n = attending ? Number(count) : 0;
    if (attending && (!/^\d+$/.test(count) || n < 1)) return setErr(ERR.INVALID_COUNT);
    setBusy(true);
    const { error } = await supabase.rpc("submit_rsvp", { p_name: name.trim(), p_attending: attending, p_count: n, p_mobile: mobile.trim() || null, p_message: msg.trim() || null });
    setBusy(false);
    if (error) { const k = Object.keys(ERR).find((k) => error.message.includes(k)); return setErr(k ? ERR[k] : "We could not save your response. Please try again."); }
    setDone(attending);
  }
  return (
    <form onSubmit={submit} noValidate className="form">
      <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" /></label>
      <fieldset><legend>Will you attend our wedding?</legend>
        <label className={`pick ${attending === true ? "on" : ""}`}><input type="radio" name="a" onChange={() => setAttending(true)} />Yes, we will attend</label>
        <label className={`pick ${attending === false ? "on" : ""}`}><input type="radio" name="a" onChange={() => setAttending(false)} />Sorry, we cannot attend</label>
      </fieldset>
      {attending && <label>Number of people attending from your family<input inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value.replace(/\D/g, ""))} /></label>}
      <label>Mobile number (optional)<input type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} maxLength={20} autoComplete="tel" /></label>
      <label>Message to the couple (optional)<textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={500} rows={3} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "Sending…" : "Send"}</button>
    </form>);
}

export default function Invitation({ s }: { s: Settings }) {
  const date = new Date(s.event_date);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false); const [noAudio, setNoAudio] = useState(false);
  const toggle = () => { const a = audio.current; if (!a) return; if (playing) { a.pause(); setPlaying(false); } else { a.volume = 0.3; a.play().then(() => setPlaying(true)).catch(() => setNoAudio(true)); } };
  return (
    <main id="top">
      <audio ref={audio} src="/music.mp3" loop preload="none" onError={() => setNoAudio(true)} />
      {!noAudio && <button className="music" onClick={toggle} aria-pressed={playing}>{playing ? "Music on" : "Music off"}</button>}
      <section className="hero">
        <p className="lead">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
        <h1>{s.groom_name}<em>&amp;</em>{s.bride_name}</h1>
        <p className="lead">Some blessings are too precious to celebrate alone. Join us as two hearts unite in the beautiful bond of Nikah.</p>
        <Flourish />
        <p className="date">{fmt(date, { day: "numeric", month: "long", year: "numeric" })}<br />{fmt(date, { hour: "numeric", minute: "2-digit", hour12: true })}</p>
        {!s.date_confirmed && <p className="small"></p>}
        <a className="btn" href="#invitation">View invitation</a>
      </section>
      <section id="invitation" className="card"><Flourish />{s.invitation_message.split(/\n\s*\n/).map((p, i) => <p key={i} className="lead">{p}</p>)}</section>
      <section className="card families">
        <div><p className="small">With the blessings of</p><p className="name">V M Muhammed<br />&amp;<br />Hazeena Muhammed</p><p className="small">parents of the bride</p></div>
        <div><p className="small">With the blessings of</p><p className="name">Siyad P H<br />&amp;<br />Shainy Siyad</p><p className="small">parents of the groom</p></div>
        
      </section>
      <section className="card">
        <h2>Nikah</h2>
        <p className="date">{fmt(date, { weekday: "long" })}, {fmt(date, { day: "numeric", month: "long", year: "numeric" })}</p>
        <p>{fmt(date, { hour: "numeric", minute: "2-digit", hour12: true })}</p>
        <Flourish />
        <p className="name">{s.venue_name}</p><p>{s.venue_location}</p>
        <a className="btn" href={s.maps_url} target="_blank" rel="noopener noreferrer">Get directions</a>
      </section>
      <section className="card"><h2>Counting down</h2><Countdown target={date} /></section>
      <section className="card"><h2>Will you join us?</h2><Rsvp open={s.rsvp_open} /></section>
      <footer>With love and prayers</footer>
    </main>);
}
