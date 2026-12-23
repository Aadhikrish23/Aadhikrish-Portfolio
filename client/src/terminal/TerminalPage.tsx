import { useEffect, useLayoutEffect, useRef, useState } from "react";
import blogApi from "../APIServices/blog.api";
import projectApi from "../APIServices/project.api";
import skillsApi from "../APIServices/skills.api";
import { useModeSwitch } from "../context/modeSwitch.context";
import { useSiteSettings } from "../context/siteSettings.context";
import { useServerData } from "../hooks/useServerData";
import { botSay, isSlashShortcut, prefersCalm } from "../utils/motion";
import { commands, type TerminalContext } from "./commands";
import { THEMES, projectKey, scrollToRow } from "./effects";
import { Banner, GlyphField, Run } from "./parts";
import { CoffeePopup, PartyPopup } from "./Popups";
import "./terminal.css";

// The keyboard: one key per command, then "random"
const QUICK = ["help", "whoami", "projects", "skills", "experience", "blog", "contact", "worm", "coffee", "party", "theme", "clear"];
const SURPRISES = ["coffee", "party", "barrelroll", "gravity", "fortune", "worm", "rm -rf /"];
const FACES = { idle: "(•‿•)", err: "(⊙_⊙)", fun: "(≧▽≦)" };

interface Entry {
  id: number;
  node: React.ReactNode;
  command?: boolean;
}

function Boot({ run }: { run: (line: string) => void }) {
  const { ownerName } = useSiteSettings();
  return (
    <>
      <Banner name={ownerName} />
      {["mounting projects", "loading skills", "starting shell"].map((step) => (
        <div key={step}>
          <span className="tm-d">[ </span>
          <span className="tm-h">ok</span>
          <span className="tm-d"> ] {step}</span>
        </div>
      ))}
      <div>
        Type <Run cmd="help" run={run} /> to begin, or tap a command below.
      </div>
    </>
  );
}

export default function TerminalPage() {
  const settings = useSiteSettings();
  const exit = useModeSwitch();
  const projects = useServerData(async () => (await projectApi.getProjects()).data).data;
  const skills = useServerData(async () => (await skillsApi.getSkills()).data).data;
  const blogs = useServerData(async () => (await blogApi.getBlogs()).data).data;

  const [entries, setEntries] = useState<Entry[]>(() => [{ id: 0, node: <Boot run={(line) => runRef.current(line)} /> }]);
  const [theme, setTheme] = useState(THEMES[0]);
  const [effectName, setEffect] = useState("");
  const [face, setFace] = useState<keyof typeof FACES>("idle");
  const [value, setValue] = useState("");
  const [down, setDown] = useState("");
  const [popup, setPopup] = useState<"coffee" | "party" | null>(null);

  const out = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const runRef = useRef<(line: string) => void>(() => {});
  const nextId = useRef(1);
  const history = useRef<string[]>([]);
  const at = useRef(0);
  const kick = useRef(0);
  const effectTimer = useRef(0);
  const typer = useRef(0);
  const scrollTo = useRef<number | null>(null);

  const add = (node: React.ReactNode, command = false) => {
    const id = nextId.current++;
    setEntries((list) => [...list, { id, node, command }]);
    return id;
  };

  const context: Omit<TerminalContext, "print" | "run"> = {
    settings,
    projects,
    skills,
    blogs,
    theme,
    setTheme,
    exit,
    popup: setPopup,
    clear: () => {
      scrollTo.current = null;
      setEntries([]);
    },
    effect: (name) => {
      clearTimeout(effectTimer.current);
      setEffect(name);
      effectTimer.current = window.setTimeout(() => setEffect(""), name === "party" ? 6000 : 1000);
    },
    gravity: () => {
      const box = out.current;
      if (!box || prefersCalm()) return;
      const drop = box.clientHeight * 0.8;
      [...box.children].slice(-40).forEach((row) =>
        row.animate(
          [
            { transform: "none" },
            { transform: `translate(${Math.random() * 60 - 30}px,${drop}px) rotate(${Math.random() * 30 - 15}deg)`, offset: 0.4 },
            { transform: `translate(0,${drop}px)`, offset: 0.75 },
            { transform: "none" },
          ],
          { duration: 2600, delay: Math.random() * 250, easing: "cubic-bezier(.5,0,.6,1)" },
        ),
      );
    },
  };

  const run = (line: string) => {
    const text = line.trim();
    kick.current = 1;
    scrollTo.current = add(
      <>
        <span className="tm-accent">$ </span>
        {text}
      </>,
      true,
    );
    if (!text) return;
    history.current.push(text);
    at.current = history.current.length;

    const [name, ...rest] = text.toLowerCase().split(/\s+/);
    if (Object.prototype.hasOwnProperty.call(commands, name)) {
      const command = commands[name];
      setFace(command.fun ? "fun" : "idle");
      if (command.quip) botSay(command.quip);
      command.run(rest.join(" "), { ...context, print: (node) => add(node), run: (l) => runRef.current(l) });
    } else {
      setFace("err");
      botSay("huh?");
      const close = Object.keys(commands).find((c) => c.startsWith(name.slice(0, 2)));
      add(
        <>
          <span className="tm-e">command not found: {name}</span> (try <Run cmd={close ?? "help"} run={(l) => runRef.current(l)} />)
        </>,
      );
    }
  };

  useEffect(() => {
    runRef.current = run;
  });

  // Long answers start at their first line, not their last
  useLayoutEffect(() => {
    if (scrollTo.current === null) return;
    const row = out.current?.querySelector(`[data-id="${scrollTo.current}"]`);
    if (row) scrollToRow(row);
  }, [entries]);

  // Quick buttons type the command out before running it
  const typeAndRun = (cmd: string, key = cmd) => {
    clearInterval(typer.current);
    if (prefersCalm()) return run(cmd);
    setDown(key);
    let i = 0;
    typer.current = window.setInterval(() => {
      setValue(cmd.slice(0, ++i));
      if (i < cmd.length) return;
      clearInterval(typer.current);
      setDown("");
      setValue("");
      runRef.current(cmd);
    }, 45);
  };

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // while a pop-up is open, Esc belongs to it
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape" && !(e.target instanceof HTMLTextAreaElement)) exit();
      if (isSlashShortcut(e)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exit]);

  useEffect(
    () => () => {
      clearInterval(typer.current);
      clearTimeout(effectTimer.current);
    },
    [],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const step = e.key === "ArrowUp" ? -1 : 1;
      at.current = Math.max(0, Math.min(history.current.length, at.current + step));
      setValue(history.current[at.current] ?? "");
    }
    if (e.key === "Tab" && value && !e.shiftKey) {
      const all = [...Object.keys(commands), ...(projects ?? []).map((p) => `open ${projectKey(p)}`)];
      const hit = all.find((c) => c.startsWith(value.toLowerCase()));
      if (hit && hit !== value) {
        e.preventDefault();
        setValue(hit);
      }
    }
  };

  const host = settings.siteName.toLowerCase();
  const effectClass = effectName ? `tm-${effectName}` : "";

  return (
    <section className={`tm tm-${theme} ${effectClass}`} aria-label="Terminal mode">
      <div className="tm-win">
        <div className="tm-bar">
          <span className="tm-dots">
            <button type="button" aria-label="Close" onClick={() => botSay("nice try. press Esc if you must.")} />
            <button
              type="button"
              aria-label="Minimise"
              onClick={() => {
                context.effect("roll");
                botSay("can't minimise greatness.");
              }}
            />
            <button type="button" aria-label="Party" onClick={() => run("party")} />
          </span>
          <span>visitor@{host}: ~</span>
          <span className="tm-hint">esc = formal mode</span>
        </div>
        <div className="tm-screen">
          <GlyphField kick={kick} />
          <div ref={out} className="tm-out custom-scrollbar" aria-live="polite">
            {entries.map((entry) => (
              <div key={entry.id} data-id={entry.id} className={`tm-line ${entry.command ? "tm-cmd" : ""}`}>
                {entry.node}
              </div>
            ))}
          </div>
          <div className="tm-sweep" aria-hidden="true" />
        </div>
        <form
          className="tm-form"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            run(value);
            setValue("");
          }}
        >
          <label htmlFor="tm-in" key={entries.length} className="tm-face">
            {FACES[face]} ❯
          </label>
          <input
            id="tm-in"
            ref={input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            placeholder="press / and type help"
          />
        </form>
      </div>
      <div className="tm-chin" aria-hidden="true">
        <span>{settings.ownerName.toUpperCase()}-3000</span>
        <span className="tm-vents" />
        <span className="tm-power" />
      </div>
      <div className="tm-keys">
        {QUICK.map((cmd) => (
          <button key={cmd} type="button" className={`tm-key ${down === cmd ? "tm-down" : ""}`} onClick={() => typeAndRun(cmd)}>
            {cmd}
          </button>
        ))}
        <button
          type="button"
          className={`tm-key tm-enter ${down === "random" ? "tm-down" : ""}`}
          onClick={() => typeAndRun(SURPRISES[Math.floor(Math.random() * SURPRISES.length)], "random")}
        >
          random {"\u21B5"}
        </button>
      </div>
      {popup === "coffee" && (
        <CoffeePopup settings={settings} onClose={() => setPopup(null)} onDrink={() => (kick.current = 4)} />
      )}
      {popup === "party" && <PartyPopup skills={skills} onClose={() => setPopup(null)} />}
    </section>
  );
}
