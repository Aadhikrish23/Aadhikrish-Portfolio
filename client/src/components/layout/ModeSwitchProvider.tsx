import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ModeSwitchContext } from "../../context/modeSwitch.context";
import { isSlashShortcut, pickGlyph, prefersCalm } from "../../utils/motion";

const SIZE = 18;

// Columns of glyphs sweep across the screen (down into the terminal, up on the way out);
// `swap` runs while the screen is covered.
function rain(canvas: HTMLCanvasElement, direction: 1 | -1, swap: () => void, done: () => void) {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.display = "block";
  const g = canvas.getContext("2d");
  const lag = Array.from({ length: Math.ceil(canvas.width / SIZE) }, () => Math.random() * 0.35);
  const start = performance.now();
  let swapped = false;
  let over = false;
  let frameId = 0;

  const swapOnce = () => {
    if (swapped) return;
    swapped = true;
    swap();
  };
  const finish = () => {
    if (over) return;
    over = true;
    clearTimeout(backup);
    cancelAnimationFrame(frameId);
    swapOnce();
    canvas.style.display = "none";
    done();
  };
  // Animation frames pause in hidden tabs, so a timer makes sure the page still switches
  const backup = window.setTimeout(finish, 1900);

  const frame = (now: number) => {
    const k = (now - start) / 1300;
    if (!g || k >= 1.1) return finish();
    const height = canvas.height;
    g.clearRect(0, 0, canvas.width, height);
    g.font = `${SIZE}px monospace`;
    lag.forEach((l, i) => {
      const head = Math.min(1, Math.max(0, (k - l) / 0.3)) * height;
      const tail = Math.min(1, Math.max(0, (k - 0.6 - l * 0.4) / 0.25)) * height;
      const y0 = direction > 0 ? tail : height - head;
      const y1 = direction > 0 ? head : height - tail;
      if (y1 <= y0) return;
      g.fillStyle = "#0b0f14";
      g.fillRect(i * SIZE, y0, SIZE, y1 - y0);
      for (let y = y0; y < y1; y += SIZE) {
        g.fillStyle = `rgba(124,164,230,${0.12 + Math.random() * 0.4})`;
        g.fillText(pickGlyph(), i * SIZE + 3, y + SIZE);
      }
      g.fillStyle = "#e8ecf1";
      g.fillText(pickGlyph(), i * SIZE + 3, direction > 0 ? y1 : y0 + SIZE);
    });
    if (k > 0.65) swapOnce();
    frameId = requestAnimationFrame(frame);
  };
  frameId = requestAnimationFrame(frame);
}

export default function ModeSwitchProvider({ children }: { children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const busy = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const latest = useRef(location);

  useEffect(() => {
    latest.current = location;
  }, [location]);

  const flip = useCallback(() => {
    if (busy.current) return;
    const { pathname, hash, state } = latest.current;
    const leaving = pathname === "/terminal";
    const go = () =>
      leaving
        ? navigate((state as { from?: string } | null)?.from ?? "/")
        : navigate("/terminal", { state: { from: pathname + hash } });

    // Fetch the terminal chunk while the curtain is still falling
    if (!leaving) void import("../../terminal/TerminalPage");
    if (prefersCalm() || !canvas.current) return void go();

    busy.current = true;
    rain(canvas.current, leaving ? -1 : 1, go, () => (busy.current = false));
  }, [navigate]);

  // "/" on any public page jumps to the terminal, where the prompt takes focus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isSlashShortcut(e) || latest.current.pathname === "/terminal") return;
      e.preventDefault();
      flip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flip]);

  return (
    <ModeSwitchContext.Provider value={flip}>
      {children}
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[60] hidden h-full w-full"
      />
    </ModeSwitchContext.Provider>
  );
}
