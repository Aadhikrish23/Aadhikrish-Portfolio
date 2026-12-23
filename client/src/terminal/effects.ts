import { pickGlyph, prefersCalm } from "../utils/motion";
import type { Project } from "../types/project.types";

export const THEMES = ["ink", "amber", "phosphor", "candy"];

// "RoninArc \u2014 Desktop Game Launcher" -> "roninarc"
export const projectKey = (p: Project) => p.title.split(/[\s\u2014-]+/)[0].toLowerCase();

// Scrolls the terminal output so `node` sits at the top of the window
export const scrollToRow = (node: Element) => {
  const out = node.closest(".tm-out");
  if (!out) return;
  const top = out.scrollTop + node.getBoundingClientRect().top - out.getBoundingClientRect().top - 12;
  out.scrollTo({ top, behavior: prefersCalm() ? "auto" : "smooth" });
};

export function confetti() {
  if (prefersCalm()) return;
  const colors = ["#7ca4e6", "#e8ecf1", "#3f6fb5"];
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement("span");
    piece.textContent = pickGlyph();
    piece.setAttribute("aria-hidden", "true");
    piece.style.cssText = `position:fixed;left:50%;top:60%;z-index:55;pointer-events:none;font:600 ${14 + Math.random() * 18}px monospace;color:${colors[i % 3]}`;
    document.body.append(piece);
    const x = (Math.random() - 0.5) * window.innerWidth;
    const y = -Math.random() * window.innerHeight * 0.7;
    piece.animate(
      [
        { transform: "translate(0,0)" },
        { transform: `translate(${x * 0.7}px,${y}px) rotate(200deg)`, offset: 0.55 },
        { transform: `translate(${x}px,${window.innerHeight * 0.5}px) rotate(540deg)`, opacity: 0 },
      ],
      { duration: 1500 + Math.random() * 900, easing: "cubic-bezier(.2,.6,.4,1)" },
    ).onfinish = () => piece.remove();
  }
}
