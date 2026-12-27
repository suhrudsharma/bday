import React, { useEffect, useState } from 'react';
import { BouquetScene, Galaxy } from './Scene';
import './App.css';

const TARGET = Date.parse('2026-12-28T18:30:00Z');
function useCountdown() {
  const [remaining, setRemaining] = useState(() => Math.max(0, TARGET - Date.now()));
  useEffect(() => {
    let offset = 0, active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const tick = () => { if (active) setRemaining(Math.max(0, TARGET - Date.now() - offset)); };
    const start = Date.now();
    fetch('https://worldtimeapi.org/api/timezone/Etc/UTC', { signal: controller.signal, cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('Clock unavailable'); return r.json(); })
      .then(data => {
        const remote = Date.parse(data.utc_datetime);
        if (active && Number.isFinite(remote)) { offset = remote - (start + Date.now()) / 2; tick(); }
      }).catch(() => {}).finally(() => clearTimeout(timeout));
    const interval = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      active = false; controller.abort(); clearTimeout(timeout); clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return remaining;
}
function Countdown({ remaining }) {
  const total = Math.ceil(remaining / 1000);
  const values = [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60];
  return <section className="countdown" aria-label="Birthday countdown">
    <p className="eyebrow"><span />Counting down to our day<span /></p>
    <div className="time-row">{['Days','Hours','Minutes','Seconds'].map((label, i) => <React.Fragment key={label}>
      {i > 0 && <b className="separator" aria-hidden="true">:</b>}
      <div className="unit"><strong key={values[i]}>{String(values[i]).padStart(2, '0')}</strong><small>{label}</small></div>
    </React.Fragment>)}</div>
  </section>;
}
export default function App() {
  const remaining = useCountdown();
  const revealed = remaining <= 0;
  return <main className={'experience' + (revealed ? ' revealed' : '')}>
    <Galaxy revealed={revealed} />
    <div className="composition">
      <header className="intro">
        <p>Christmas? Nah. <br/>New Year? Nah.</p>
        <h1>{revealed ? 'Happy birthday, beautiful.' : 'A much more special day...'}</h1>
      </header>
      <div className="bouquet-stage"><BouquetScene revealed={revealed} /></div>
      {revealed ? <section className="reveal-message"><p className="eyebrow">Your day has arrived</p></section> : <Countdown remaining={remaining} />}
    </div>
  </main>;
}
