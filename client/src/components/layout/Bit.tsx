import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useModeSwitch } from "../../context/modeSwitch.context";
import "./bit.css";

const LURES = [
  "psst\u2026 want the nerd version?",
  "click me. I don't byte.",
  "there's a game hidden in here.",
  "the other side has coffee.",
];

// The robot guide: the way into (and out of) the terminal
export default function Bit() {
  const inTerminal = useLocation().pathname === "/terminal";
  const flip = useModeSwitch();
  const [line, setLine] = useState("");
  const [show, setShow] = useState(false);
  const eyes = useRef<SVGGElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hush = useRef(0);

  useEffect(() => {
    const speak = (text: string, ms = 4500) => {
      setLine(text);
      setShow(true);
      clearTimeout(hush.current);
      hush.current = window.setTimeout(() => setShow(false), ms);
    };
    const onSay = (e: Event) => speak((e as CustomEvent<string>).detail);
    window.addEventListener("bit:say", onSay);

    let lure = 0;
    const first = window.setTimeout(
      () => speak(inTerminal ? "welcome inside! try: worm" : LURES[0], 5000),
      900,
    );
    const nag = inTerminal
      ? 0
      : window.setInterval(() => speak(LURES[++lure % LURES.length]), 12000);

    return () => {
      window.removeEventListener("bit:say", onSay);
      clearTimeout(first);
      clearInterval(nag);
      clearTimeout(hush.current);
    };
  }, [inTerminal]);

  useEffect(() => {
    const look = (e: PointerEvent) => {
      if (!button.current || !eyes.current) return;
      const r = button.current.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const length = Math.hypot(dx, dy) || 1;
      eyes.current.style.translate = `${(dx / length) * 4}px ${(dy / length) * 3}px`;
    };
    window.addEventListener("pointermove", look);
    return () => window.removeEventListener("pointermove", look);
  }, []);

  return (
    <div className={`bit ${inTerminal ? "bit-inside" : ""}`}>
      <p aria-hidden="true" className={`bit-say ${show ? "" : "bit-off"}`}>
        {line}
      </p>
      <button
        ref={button}
        type="button"
        className="bit-bot"
        onClick={flip}
        onPointerEnter={() => void import("../../terminal/TerminalPage")}
        aria-label={`Switch to ${inTerminal ? "formal" : "terminal"} mode`}
      >
        <svg viewBox="0 0 100 108" aria-hidden="true">
          <g className="bit-antenna">
            <line x1="50" y1="22" x2="50" y2="8" />
            <circle cx="50" cy="7" r="5" />
          </g>
          <path d="M34 86v12h-8M66 86v12h8M86 58l8 12" />
          <path className="bit-arm" d="M14 58 4 46" />
          <rect className="bit-case" x="14" y="22" width="72" height="66" rx="14" />
          <rect className="bit-glass" x="23" y="31" width="54" height="42" rx="8" />
          <g ref={eyes}>
            <g className="bit-eyes">
              <rect x="35" y="42" width="8" height="12" rx="3" />
              <rect x="57" y="42" width="8" height="12" rx="3" />
            </g>
          </g>
          <path className="bit-mouth" d="M41 62q9 7 18 0" />
          <circle className="bit-led" cx="72" cy="81" r="3" />
        </svg>
        <span className="bit-tag">{inTerminal ? "GO FORMAL" : "NERD MODE"}</span>
      </button>
    </div>
  );
}
