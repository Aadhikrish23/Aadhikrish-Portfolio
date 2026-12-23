import { useEffect, useRef, useState } from "react";

type Point = [number, number];
const W = 20;
const H = 12;
const KEYS: Record<string, Point> = {
  arrowup: [0, -1],
  w: [0, -1],
  arrowdown: [0, 1],
  s: [0, 1],
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
};

export default function Worm() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState("");

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const room = canvas.closest(".tm-out")?.clientWidth ?? 400;
    const size = Math.max(12, Math.min(22, Math.floor((room - 40) / W)));
    canvas.width = W * size;
    canvas.height = H * size;

    const body: Point[] = [[5, 6], [4, 6], [3, 6]];
    let dir: Point = [1, 0];
    let next: Point = dir;
    let food: Point = [13, 6];
    let points = 0;
    let from: Point | null = null;
    let timer = 0;

    const turn = (x: number, y: number) => {
      if (x !== -dir[0] || y !== -dir[1]) next = [x, y];
    };
    const taken = (p: Point, list: Point[]) => list.some(([x, y]) => x === p[0] && y === p[1]);
    const draw = () => {
      g.fillStyle = "#0b0f14";
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = "#f2b76b";
      g.fillRect(food[0] * size + 3, food[1] * size + 3, size - 6, size - 6);
      body.forEach(([x, y], i) => {
        g.fillStyle = i ? "#3f6fb5" : "#e8ecf1";
        g.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      });
    };
    const stop = () => {
      clearInterval(timer);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("worm:start", retire);
    };
    const end = (why: string) => {
      stop();
      setOver(why);
    };
    // Only one game listens to the keyboard at a time
    const retire = () => end("retired.");
    // Capture phase, so arrows and Esc do not reach the terminal while playing
    function onKey(e: KeyboardEvent) {
      const key = e.key.toLowerCase();
      if (!KEYS[key] && key !== "q" && key !== "escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (KEYS[key]) turn(...KEYS[key]);
      else end("you fled.");
    }

    canvas.onpointerdown = (e) => (from = [e.clientX, e.clientY]);
    canvas.onpointerup = (e) => {
      if (!from) return;
      const dx = e.clientX - from[0];
      const dy = e.clientY - from[1];
      if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0);
      else turn(0, Math.sign(dy));
    };

    window.dispatchEvent(new Event("worm:start"));
    window.addEventListener("worm:start", retire);
    window.addEventListener("keydown", onKey, true);
    timer = window.setInterval(() => {
      dir = next;
      const head: Point = [body[0][0] + dir[0], body[0][1] + dir[1]];
      const wall = head[0] < 0 || head[1] < 0 || head[0] >= W || head[1] >= H;
      if (wall || taken(head, body.slice(0, -1))) return end("bonk.");
      body.unshift(head);
      if (head[0] === food[0] && head[1] === food[1]) {
        setScore(++points);
        do food = [Math.floor(Math.random() * W), Math.floor(Math.random() * H)];
        while (taken(food, body));
      } else body.pop();
      draw();
    }, 140);
    draw();

    return stop;
  }, []);

  return (
    <div>
      <div>
        score {score} <span className="tm-d">{"  "}arrows / WASD or swipe · q to quit</span>
      </div>
      <canvas ref={ref} className="tm-worm" aria-label="Worm game" />
      {over && (
        <div>
          <span className="tm-h">{over}</span> final score {score}. type worm to retry.
        </div>
      )}
    </div>
  );
}
