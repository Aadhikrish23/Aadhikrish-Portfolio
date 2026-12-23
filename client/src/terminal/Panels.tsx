import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Blog } from "../types/blog.types";
import type { Project } from "../types/project.types";
import type { SiteSettings } from "../types/settings.types";
import type { Skill } from "../types/skills.types";
import { botSay } from "../utils/motion";
import { projectKey } from "./effects";
import { Run } from "./parts";

const CATEGORY_NAMES: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  ai: "AI / Services",
  database: "Database",
  tools: "Tools",
};
const CATEGORY_ORDER = Object.keys(CATEGORY_NAMES);

// "Express.JS" and "Express" are the same thing
const plain = (name: string) => name.toLowerCase().replace(/\.?js$|[^a-z0-9]/g, "");

/* ---------- skills: a system monitor. Pick a skill to see where it was used ---------- */
export function SkillsPanel({ skills, projects, run }: { skills: Skill[]; projects?: Project[]; run: (line: string) => void }) {
  const [picked, setPicked] = useState<Skill | null>(null);
  const groups = skills.reduce<Record<string, Skill[]>>((acc, s) => {
    (acc[s.category] ??= []).push(s);
    return acc;
  }, {});
  const categories = [...new Set([...CATEGORY_ORDER, ...Object.keys(groups)])].filter((c) => groups[c]);
  const usedIn = picked
    ? (projects ?? []).filter((p) => p.techStack.some((t) => plain(t) === plain(picked.name)))
    : [];
  let row = 0;

  return (
    <div className="tm-block">
      <div className="tm-monitor">
        {categories.map((category) => (
          <div key={category} className="tm-panel">
            <div className="tm-panel-head">
              <span>{CATEGORY_NAMES[category] ?? category}</span>
              <span>{groups[category].length}</span>
            </div>
            {[...groups[category]]
              .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name))
              .map((skill) => {
                const delay = row++ * 60;
                return (
                  <button
                    key={skill._id ?? skill.name}
                    type="button"
                    className="tm-skill"
                    aria-pressed={picked?.name === skill.name}
                    onClick={() => setPicked(skill)}
                  >
                    {skill.iconUrl ? <img src={skill.iconUrl} alt="" /> : <i>{skill.name[0]}</i>}
                    <span>{skill.name}</span>
                    <span className="tm-meter" aria-label={`level ${skill.level} of 10`}>
                      {Array.from({ length: 10 }, (_, i) => (
                        <b
                          key={i}
                          className={i < skill.level ? "on" : ""}
                          style={{ animationDelay: `${delay + i * 35}ms` }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
          </div>
        ))}
      </div>
      <div className="tm-note" role="status">
        {!picked ? (
          <span className="tm-d">pick a skill to see where it was used.</span>
        ) : usedIn.length ? (
          <>
            <span className="tm-h">{picked.name}</span> shipped in{" "}
            {usedIn.map((p, i) => (
              <span key={p._id}>
                {i > 0 && " · "}
                <Run cmd={`open ${projectKey(p)}`} run={run}>
                  {p.title}
                </Run>
              </span>
            ))}
          </>
        ) : (
          <>
            <span className="tm-h">{picked.name}</span> <span className="tm-d">not in a listed project yet.</span>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- experience: the career as a git log ---------- */
const hash = (text: string) =>
  [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7).toString(16).padStart(7, "0").slice(0, 7);

export function GitLog({ settings, run }: { settings: SiteSettings; run: (line: string) => void }) {
  return (
    <ol className="tm-log">
      <li className="tm-future">
        <div className="tm-d">next commit</div>
        <div>
          your team? <Run cmd="contact" run={run} />
        </div>
      </li>
      {settings.about.experiences.map((x, i) => (
        <li key={`${x.company}-${x.role}`} style={{ animationDelay: `${250 + i * 300}ms` }}>
          <div>
            <span className="tm-hash">commit {hash(x.company + x.role)}</span>
            {i === 0 && <span className="tm-ref">HEAD → now</span>}
          </div>
          <div className="tm-role">{x.role}</div>
          <div className="tm-d">{x.company}</div>
          <ul>
            {x.highlights.map((h, j) => (
              <li key={h} style={{ animationDelay: `${500 + i * 300 + j * 220}ms` }}>
                {h}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/* ---------- blog: posts as floppy disks ---------- */
const postDate = (b: Blog) =>
  new Date(b.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const readMinutes = (b: Blog) => Math.max(1, Math.ceil(b.content.split(/\s+/).length / 200));
const postTags = (b: Blog) => b.tags.flatMap((t) => t.split(",")).map((t) => t.trim()).filter(Boolean);

export function Floppies({ blogs, run }: { blogs: Blog[]; run: (line: string) => void }) {
  return (
    <div className="tm-disks">
      {blogs.map((b, i) => {
        const tags = postTags(b);
        return (
          <button
            key={b._id}
            type="button"
            className="tm-disk"
            style={{ animationDelay: `${i * 130}ms` }}
            onClick={() => run(`read ${i + 1}`)}
          >
            <span className="tm-shutter" aria-hidden="true" />
            <span className="tm-label">
              {b.coverImage && <img src={b.coverImage} alt="" />}
              <strong>{b.title}</strong>
              <small>
                {postDate(b)} · {readMinutes(b)} min read
              </small>
              {tags.length > 0 && <small>{tags.slice(0, 3).join(" / ")}</small>}
            </span>
            <span className="tm-insert">insert disk to read</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- read: a whole post, without leaving the machine ---------- */
export function Reader({ blog, run }: { blog: Blog; run: (line: string) => void }) {
  return (
    <article className="tm-block tm-radio tm-reader">
      <div className="tm-panel-head">
        <span>disk loaded</span>
        <span>
          {postDate(blog)} · {readMinutes(blog)} min
        </span>
      </div>
      <div className="tm-reader-body">
        <h3>{blog.title}</h3>
        {blog.coverImage && <img src={blog.coverImage} alt="" />}
        <div className="prose prose-sm prose-theme max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ href, children }) => (
                <a href={href} target="_blank" rel="noreferrer">
                  {children}
                </a>
              ),
            }}
          >
            {blog.content}
          </ReactMarkdown>
        </div>
        {postTags(blog).length > 0 && <p className="tm-d">{postTags(blog).join(" / ")}</p>}
        <p>
          <span className="tm-d">end of disk. </span>
          <Run cmd="blog" run={run}>
            back to the shelf
          </Run>
        </p>
      </div>
    </article>
  );
}

/* ---------- contact: write a message here, send it from your own mail app ---------- */
export function Transmitter({ settings }: { settings: SiteSettings }) {
  const { email, githubUrl, linkedinUrl } = settings.contact;
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  const send = () => {
    setSending(true);
    botSay("beaming it over\u2026");
    window.setTimeout(() => {
      setSending(false);
      window.location.href = `mailto:${email}?subject=${encodeURIComponent("Hello from your terminal")}&body=${encodeURIComponent(message)}`;
    }, 1100);
  };

  return (
    <div className="tm-block tm-radio">
      <div className="tm-panel-head">
        <span>open channel</span>
        <span className="tm-live">listening</span>
      </div>
      <p>{settings.contact.heading}</p>
      {email && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            aria-label="Your message"
            placeholder="type your message…"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="tm-actions">
            <button type="submit" className="tm-main" disabled={!message.trim() || sending}>
              {sending ? "transmitting" : "transmit"}
            </button>
            <button
              type="button"
              onClick={() =>
                navigator.clipboard.writeText(email).then(
                  () => setCopied(true),
                  () => setCopied(false),
                )
              }
            >
              {copied ? "copied" : "copy email"}
            </button>
            <span className={`tm-waves ${sending ? "on" : ""}`} aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${i * -0.11}s` }} />
              ))}
            </span>
          </div>
          <div className="tm-d">opens your mail app with the message filled in.</div>
        </form>
      )}
      <div className="tm-links">
        {email && (
          <a className="tm-link" href={`mailto:${email}`}>
            {email}
          </a>
        )}
        {githubUrl && (
          <a className="tm-link" href={githubUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>
        )}
        {linkedinUrl && (
          <a className="tm-link" href={linkedinUrl} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        )}
      </div>
    </div>
  );
}
