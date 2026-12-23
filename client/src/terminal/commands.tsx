import type { Blog } from "../types/blog.types";
import type { Project } from "../types/project.types";
import type { SiteSettings } from "../types/settings.types";
import type { Skill } from "../types/skills.types";
import { STATUS_LABELS } from "../utils/project";
import { THEMES, confetti, projectKey } from "./effects";
import { Banner, Ext, FakeDelete, Field, Loader, Run, Scramble } from "./parts";
import Worm from "./Worm";
import IdCard from "./IdCard";
import { Floppies, GitLog, Reader, SkillsPanel, Transmitter } from "./Panels";

export interface TerminalContext {
  settings: SiteSettings;
  projects?: Project[];
  skills?: Skill[];
  blogs?: Blog[];
  theme: string;
  print: (node: React.ReactNode) => void;
  run: (line: string) => void;
  clear: () => void;
  exit: () => void;
  setTheme: (theme: string) => void;
  effect: (name: "party" | "roll") => void;
  popup: (name: "coffee" | "party") => void;
  gravity: () => void;
}

interface Command {
  desc: string;
  /** What the robot says when it is used */
  quip?: string;
  fun?: boolean;
  hidden?: boolean;
  run: (arg: string, t: TerminalContext) => void;
}

const FORTUNES = [
  "It works on my machine. Ship the machine.",
  "You will fix one bug and meet its two cousins.",
  "A missing semicolon is in your past, not your future.",
  "The cache is lying to you.",
  "Today is a good day to delete code.",
];

const waiting = (t: TerminalContext) =>
  t.print(<span className="tm-d">still waking the server. try again in a few seconds.</span>);

const contactLines = (s: SiteSettings) => (
  <>
    {s.contact.email && (
      <Field label="email">
        <Ext href={`mailto:${s.contact.email}`}>{s.contact.email}</Ext>
      </Field>
    )}
    {s.contact.githubUrl && (
      <Field label="github">
        <Ext href={s.contact.githubUrl} />
      </Field>
    )}
    {s.contact.linkedinUrl && (
      <Field label="linkedin">
        <Ext href={s.contact.linkedinUrl} />
      </Field>
    )}
  </>
);

// To add a command, add one entry here
export const commands: Record<string, Command> = {
  help: {
    desc: "list commands",
    quip: "read the manual. rare. respect.",
    run: (_, t) => {
      t.print(<Scramble text="Available commands" />);
      Object.entries(commands)
        .filter(([, c]) => !c.hidden)
        .forEach(([name, c]) =>
          t.print(
            <>
              {"  "}
              <Run cmd={name} run={t.run} />
              <span className="tm-d">{" ".repeat(Math.max(1, 12 - name.length)) + c.desc}</span>
            </>,
          ),
        );
      t.print(<span className="tm-d">Tab completes, ↑/↓ recalls history, Esc leaves.</span>);
    },
  },
  whoami: {
    desc: "who is this",
    quip: "scanning\u2026 yep, that's the one.",
    run: (_, t) => t.print(<IdCard settings={t.settings} run={t.run} />),
  },
  about: {
    desc: "the longer story",
    run: (_, t) => {
      t.print(t.settings.about.statement);
      t.settings.about.paragraphs.forEach((p) => t.print(`\n${p}`));
      if (t.settings.about.interests) t.print(<Field label="interests">{t.settings.about.interests}</Field>);
    },
  },
  experience: {
    desc: "where I work",
    quip: "git blame says: all me.",
    run: (_, t) => t.print(<GitLog settings={t.settings} run={t.run} />),
  },
  skills: {
    desc: "what I use",
    quip: "I only know two of these.",
    run: (_, t) => {
      if (!t.skills) return waiting(t);
      t.print(<SkillsPanel skills={t.skills} projects={t.projects} run={t.run} />);
    },
  },
  projects: {
    desc: "what I built",
    quip: "blow on the cartridge first.",
    run: (_, t) => {
      if (!t.projects) return waiting(t);
      t.print(
        <div className="tm-carts">
          {t.projects.map((p, i) => (
            <button
              key={p._id}
              type="button"
              className="tm-cart"
              style={{ animationDelay: `${i * 110}ms` }}
              onClick={() => t.run(`open ${projectKey(p)}`)}
            >
              <small>
                CART {String(i + 1).padStart(2, "0")}
                {p.status && ` · ${STATUS_LABELS[p.status]}`}
              </small>
              {p.image && <img src={p.image} alt="" />}
              <b>{p.title}</b>
              <span className="tm-pins" />
            </button>
          ))}
        </div>,
      );
      t.print(<span className="tm-d">pick a cartridge, or type open &lt;name&gt;</span>);
    },
  },
  open: {
    desc: "open <project>",
    run: (arg, t) => {
      if (!t.projects) return waiting(t);
      const p = t.projects[Number(arg) - 1] ?? t.projects.find((x) => projectKey(x) === arg);
      if (!p)
        return t.print(
          <>
            <span className="tm-e">{arg ? `no such project: ${arg}` : "usage: open <name|number>"}</span> (try{" "}
            <Run cmd="projects" run={t.run} />)
          </>,
        );
      t.print(
        <Loader label={`fetching ${projectKey(p)}`}>
          <Scramble text={p.title} />
          {p.image && <img className="tm-shot" src={p.image} alt={p.title} />}
          <div>{p.description.replace(/\r/g, "")}</div>
          {p.status && <Field label="status">{STATUS_LABELS[p.status]}</Field>}
          <Field label="stack">{p.techStack.join(", ")}</Field>
          {p.githubUrl && (
            <Field label="code">
              <Ext href={p.githubUrl} />
            </Field>
          )}
          {p.liveUrl && (
            <Field label="live">
              <Ext href={p.liveUrl} />
            </Field>
          )}
        </Loader>,
      );
    },
  },
  blog: {
    desc: "what I wrote",
    quip: "ancient storage, fresh words.",
    run: (_, t) => {
      if (!t.blogs) return waiting(t);
      if (!t.blogs.length) return t.print(<span className="tm-d">no posts yet.</span>);
      t.print(<Floppies blogs={t.blogs} run={t.run} />);
    },
  },
  read: {
    desc: "read <post number>",
    quip: "shh. reading.",
    run: (arg, t) => {
      if (!t.blogs) return waiting(t);
      const post = t.blogs[Number(arg) - 1] ?? t.blogs.find((b) => b.slug === arg);
      if (!post)
        return t.print(
          <>
            <span className="tm-e">{arg ? `no such post: ${arg}` : "usage: read <number>"}</span> (try{" "}
            <Run cmd="blog" run={t.run} />)
          </>,
        );
      t.print(<Reader blog={post} run={t.run} />);
    },
  },
  contact: {
    desc: "reach me",
    quip: "go on, say hi!",
    run: (_, t) => t.print(<Transmitter settings={t.settings} />),
  },
  neofetch: {
    desc: "system card",
    run: (_, t) => {
      t.print(<Banner name={t.settings.ownerName} />);
      t.print(<Field label="role">{t.settings.hero.tagline}</Field>);
      if (t.projects) t.print(<Field label="projects">{t.projects.length}</Field>);
      if (t.skills) t.print(<Field label="skills">{t.skills.length}</Field>);
    },
  },
  worm: { desc: "play a tiny game", quip: "beat my score: 2.", fun: true, run: (_, t) => t.print(<Worm />) },
  coffee: {
    desc: "brew some",
    quip: "none for me, I short-circuit.",
    fun: true,
    run: (_, t) => {
      t.popup("coffee");
      t.print(<span className="tm-d">brewing…</span>);
    },
  },
  theme: {
    desc: "change colours",
    run: (arg, t) => {
      const next = THEMES.includes(arg) ? arg : THEMES[(THEMES.indexOf(t.theme) + 1) % THEMES.length];
      t.setTheme(next);
      t.print(
        <>
          <span className="tm-d">theme: </span>
          <span className="tm-h">{next}</span>
          <span className="tm-d"> ({THEMES.join(" | ")})</span>
        </>,
      );
    },
  },
  party: {
    desc: "do not press",
    quip: "I LOVE THIS SONG",
    fun: true,
    run: (_, t) => {
      t.popup("party");
      t.print(<span className="tm-d">party started.</span>);
    },
  },
  barrelroll: {
    desc: "spin it",
    quip: "I'm gonna be sick.",
    fun: true,
    run: (_, t) => {
      t.effect("roll");
      t.print("wheee.");
    },
  },
  gravity: {
    desc: "drop everything",
    quip: "who turned off physics?!",
    fun: true,
    run: (_, t) => {
      t.gravity();
      t.print("oops.");
    },
  },
  fortune: {
    desc: "wisdom, sort of",
    run: (_, t) => t.print(`» ${FORTUNES[Math.floor(Math.random() * FORTUNES.length)]}`),
  },
  matrix: {
    desc: "make it rain",
    quip: "there is no spoon.",
    fun: true,
    run: (_, t) => {
      t.effect("party");
      t.print("wake up, visitor.");
    },
  },
  sudo: {
    desc: "try: sudo hire-me",
    quip: "excellent decision.",
    fun: true,
    run: (arg, t) => {
      if (arg !== "hire-me") return t.print(<span className="tm-e">permission denied</span>);
      confetti();
      t.print(
        <Loader label="escalating privileges">
          <div>
            <span className="tm-h">ACCESS GRANTED</span> good choice.
          </div>
          {contactLines(t.settings)}
        </Loader>,
      );
    },
  },
  rm: {
    desc: "(don't)",
    quip: "NOT THE FILES!!",
    hidden: true,
    run: (arg, t) => {
      if (!arg.startsWith("-rf")) return t.print(<span className="tm-d">rm: nothing to remove. phew.</span>);
      const files = [...(t.projects ?? []).map(projectKey), "skills", "coffee_machine", "the_cloud", "homework"];
      t.print(<FakeDelete files={files} />);
    },
  },
  clear: { desc: "clear the screen", quip: "tidy. nice.", run: (_, t) => t.clear() },
  exit: { desc: "back to formal mode", run: (_, t) => t.exit() },
};
