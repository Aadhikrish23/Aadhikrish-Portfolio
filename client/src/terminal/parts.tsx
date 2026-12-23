import { useEffect, useRef, useState } from "react";
import { pickGlyph, prefersCalm } from "../utils/motion";
import { scrollToRow } from "./effects";

const toBottom = (node: Element | null) => {
  const out = node?.closest(".tm-out");
  if (out) out.scrollTop = out.scrollHeight;
};

// Headings "decrypt" into place
export function Scramble({ text }: { text: string }) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (prefersCalm()) return;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const done = Math.max(0, Math.floor(((now - start) / 600) * text.length));
      const rest = [...text.slice(done)].map((c) => (c === " " ? " " : pickGlyph())).join("");
      setShown(text.slice(0, done) + rest);
      if (done < text.length) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [text]);

  return <span className="tm-h">{shown}</span>;
}

// Fake progress bar, then the content
export function Loader({ label, children }: { label: string; children: React.ReactNode }) {
  const [step, setStep] = useState(() => (prefersCalm() ? 20 : 0));
  const row = useRef<HTMLDivElement>(null);
  const done = step >= 20;

  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => setStep((s) => s + 1), 28);
    return () => clearInterval(id);
  }, [done]);

  useEffect(() => {
    if (done && row.current) scrollToRow(row.current);
  }, [done]);

  return (
    <div ref={row}>
      <div>
        <span className="tm-d">{label} </span>
        <span className="tm-accent">
          [{"\u2588".repeat(step)}
          {"\u2591".repeat(20 - step)}] {step * 5}%
        </span>
      </div>
      {done && children}
    </div>
  );
}

// The harmless "rm -rf /"
export function FakeDelete({ files }: { files: string[] }) {
  const [count, setCount] = useState(() => (prefersCalm() ? files.length + 1 : 0));
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    toBottom(end.current);
    if (count > files.length) return;
    const id = window.setTimeout(() => setCount((c) => c + 1), 260);
    return () => clearTimeout(id);
  }, [count, files.length]);

  return (
    <div ref={end}>
      {files.slice(0, count).map((file) => (
        <div key={file} className="tm-e">
          deleting /{file} ...
        </div>
      ))}
      {count > files.length && (
        <div>
          <span className="tm-h">just kidding.</span> everything is fine. probably.
        </div>
      )}
    </div>
  );
}

// Drifting characters behind the output; they speed up on each command and react to the pointer
export function GlyphField({ kick }: { kick: React.RefObject<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    const host = canvas?.parentElement;
    if (!canvas || !g || !host || prefersCalm()) return;

    const mouse = { x: -999, y: -999 };
    const fit = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    fit();
    const dots = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      v: 0.15 + Math.random() * 0.5,
      ch: pickGlyph(),
    }));
    window.addEventListener("resize", fit);
    host.addEventListener("pointermove", move);

    let frame = 0;
    const draw = () => {
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.font = "13px monospace";
      for (const q of dots) {
        q.y -= q.v * (1 + kick.current * 14);
        if (q.y < 0) {
          q.y = canvas.height;
          q.x = Math.random() * canvas.width;
          q.ch = pickGlyph();
        }
        const near = Math.max(0, 1 - Math.hypot(q.x - mouse.x, q.y - mouse.y) / 150);
        g.fillStyle = `rgba(124,164,230,${0.14 + near * 0.8})`;
        g.fillText(q.ch, q.x + near * 8, q.y);
      }
      kick.current *= 0.93;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
      host.removeEventListener("pointermove", move);
    };
  }, [kick]);

  return <canvas ref={ref} aria-hidden="true" className="tm-bg" />;
}

export const Ext = ({ href, children }: { href: string; children?: React.ReactNode }) => (
  <a className="tm-link" href={href} target="_blank" rel="noreferrer">
    {children ?? href}
  </a>
);

export const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <span className="tm-d">{label.padEnd(10)}</span>
    {children}
  </div>
);

export const Run = ({ cmd, run, children }: { cmd: string; run: (c: string) => void; children?: React.ReactNode }) => (
  <button type="button" className="tm-link" onClick={() => run(cmd)}>
    {children ?? cmd}
  </button>
);

export const Banner = ({ name }: { name: string }) => <div className="tm-logo">{name}</div>;

// A portrait that resolves from big pixels to sharp, like a slow scan
export function PixelPhoto({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    let timer = 0;
    const image = new Image();
    image.onload = () => {
      canvas.width = 360;
      canvas.height = Math.round((360 * image.naturalHeight) / image.naturalWidth);
      // block sizes, coarse to fine; the last one is the real photo
      const blocks = prefersCalm() ? [1] : [45, 30, 20, 12, 8, 5, 3, 1];
      const small = document.createElement("canvas");
      let i = 0;
      const step = () => {
        const block = blocks[i++];
        small.width = Math.ceil(canvas.width / block);
        small.height = Math.ceil(canvas.height / block);
        small.getContext("2d")?.drawImage(image, 0, 0, small.width, small.height);
        g.imageSmoothingEnabled = block === 1;
        if (block === 1) g.drawImage(image, 0, 0, canvas.width, canvas.height);
        else g.drawImage(small, 0, 0, canvas.width, canvas.height);
        if (i < blocks.length) timer = window.setTimeout(step, 140);
      };
      step();
    };
    image.src = src;
    return () => {
      image.onload = null;
      clearTimeout(timer);
    };
  }, [src]);

  return <canvas ref={ref} role="img" aria-label={alt} className="tm-photo" />;
}
