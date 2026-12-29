"use client";

import { useEffect, useState } from "react";

const OPENS_AT = new Date("2026-12-31T21:00:00.000Z ").getTime();

function parts(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 };
}

export default function RegistrationCountdown() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = parts(OPENS_AT - now);
  const opened = now >= OPENS_AT;
  return (
    <div className="event-callout registration-countdown" role="timer" aria-live="off">
      <span>{opened ? "REGISTRATION IS OPEN" : "REGISTRATION OPENS JANUARY 1, 2027 · ETHIOPIA TIME"}</span>
      {opened ? <b>You can register using the form below.</b> : <div className="registration-countdown-units">{[["DAYS", remaining.days], ["HOURS", remaining.hours], ["MINUTES", remaining.minutes], ["SECONDS", remaining.seconds]].map(([label, value]) => <div key={label}><strong>{String(value).padStart(2, "0")}</strong><small>{label}</small></div>)}</div>}
    </div>
  );
}
