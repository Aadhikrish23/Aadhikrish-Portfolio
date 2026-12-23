import { useEffect, useRef, useState } from "react";
import type { SiteSettings } from "../types/settings.types";
import type { Skill } from "../types/skills.types";
import { botSay, prefersCalm } from "../utils/motion";

// A native dialog: it traps focus, closes on Esc and sits above everything
function Popup({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} className="tm-pop" aria-label={title} onClose={onClose}>
      <div className="tm-pop-head">
        <span>{title}</span>
        <button type="button" onClick={() => ref.current?.close()}>
          close · esc
        </button>
      </div>
      {children}
    </dialog>
  );
}

const STAGES = ["grinding beans\u2026", "pouring\u2026", "your coffee is ready.", "gone. you feel unstoppable."];

export function CoffeePopup({ settings, onClose, onDrink }: { settings: SiteSettings; onClose: () => void; onDrink: () => void }) {
  const [stage, setStage] = useState(() => (prefersCalm() ? 2 : 0));
  const email = settings.contact.email;

  useEffect(() => {
    if (prefersCalm()) return;
    const timers = [window.setTimeout(() => setStage(1), 1100), window.setTimeout(() => setStage(2), 4000)];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <Popup title="coffee break" onClose={onClose}>
      <svg viewBox="0 0 260 250" className={`tm-brew tm-stage-${stage}`} aria-hidden="true">
        {/* machine */}
        <g className="tm-machine">
          <rect x="40" y="8" width="180" height="62" rx="12" fill="#2b3647" />
          <rect x="56" y="22" width="70" height="30" rx="5" fill="#0b0f14" />
          <rect className="tm-gauge" x="62" y="34" width="58" height="6" rx="3" fill="#7ee0a1" />
          <circle cx="170" cy="37" r="9" fill="#d9a25c" />
          <circle cx="197" cy="37" r="9" fill="#3a475c" />
          <rect x="112" y="70" width="36" height="16" rx="3" fill="#3a475c" />
        </g>
        <rect className="tm-stream" x="126" y="86" width="8" height="106" rx="4" fill="#8a5a34" />
        {/* mug */}
        <defs>
          <clipPath id="tm-cup">
            <path d="M84 128h92v74a20 20 0 0 1-20 20h-52a20 20 0 0 1-20-20z" />
          </clipPath>
        </defs>
        <path d="M176 144h12a22 22 0 0 1 0 44h-12" fill="none" stroke="#e8ecf1" strokeWidth="9" />
        <g clipPath="url(#tm-cup)">
          <rect x="84" y="128" width="92" height="94" fill="#11161d" />
          <g className="tm-liquid">
            <rect x="84" y="144" width="92" height="90" fill="#8a5a34" />
            <rect x="84" y="140" width="92" height="9" rx="4" fill="#d9a25c" />
          </g>
        </g>
        <path d="M84 128h92v74a20 20 0 0 1-20 20h-52a20 20 0 0 1-20-20z" fill="none" stroke="#e8ecf1" strokeWidth="5" />
        <g className="tm-vapour" fill="none" stroke="#b2becc" strokeWidth="4" strokeLinecap="round">
          <path d="M108 120q-10-12 0-22t0-22" />
          <path d="M130 118q10-12 0-22t0-22" />
          <path d="M152 120q-10-12 0-22t0-22" />
        </g>
        <rect x="60" y="228" width="140" height="8" rx="4" fill="#3a475c" />
      </svg>
      <p className="tm-pop-status" role="status">
        {STAGES[stage]}
      </p>
      <div className="tm-pop-actions">
        <button
          type="button"
          disabled={stage !== 2}
          onClick={() => {
            setStage(3);
            botSay("WHOA. slow down.");
            onDrink();
          }}
        >
          drink it
        </button>
        {email && (
          <a className="tm-pop-main" href={`mailto:${email}?subject=${encodeURIComponent("Coffee chat?")}`}>
            make it a real one
          </a>
        )}
      </div>
    </Popup>
  );
}

const COLOURS = ["#7ca4e6", "#d9a25c", "#7ee0a1", "#f59ad0"];

export function PartyPopup({ skills, onClose }: { skills?: Skill[]; onClose: () => void }) {
  const [round, setRound] = useState(0);
  const dancers = (skills?.length ? skills.map((s) => s.name) : ["you", "me", "the bugs"]).slice(0, 14);

  return (
    <Popup title="the whole stack showed up" onClose={onClose}>
      <div className="tm-club">
        <span className="tm-beam" />
        <span className="tm-beam tm-beam-2" />
        <span className="tm-ball" />
        <div className="tm-rain" key={round} aria-hidden="true">
          {Array.from({ length: 50 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 37) % 100}%`,
                background: COLOURS[i % COLOURS.length],
                animationDelay: `${((i * 13) % 30) / 10}s`,
                animationDuration: `${2.2 + ((i * 7) % 15) / 10}s`,
              }}
            />
          ))}
        </div>
        <ul className="tm-floor">
          {dancers.map((name, i) => (
            <li key={name} style={{ "--c": COLOURS[i % COLOURS.length], animationDelay: `${(i % 4) * -0.15}s` } as React.CSSProperties}>
              <span className="tm-head">{i % 3 === 0 ? "^o^" : i % 3 === 1 ? "•‿•" : ">‿<"}</span>
              <span className="tm-shirt">{name}</span>
              <span className="tm-feet" />
            </li>
          ))}
        </ul>
      </div>
      <div className="tm-pop-actions">
        <button
          type="button"
          onClick={() => {
            setRound((r) => r + 1);
            botSay("DROP THE BEAT!");
          }}
        >
          more confetti
        </button>
      </div>
    </Popup>
  );
}
