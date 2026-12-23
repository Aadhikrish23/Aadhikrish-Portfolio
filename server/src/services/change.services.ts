import Change, { type ChangeKind } from "../models/change.model";
import Project from "../models/project.model";
import Skill from "../models/skill.model";
import Blog from "../models/blog.model";
import Settings from "../models/settings.model";
import projectServices from "./project.services";
import AppError from "../utils/AppError";

// The fields a change can touch. Display order is tracked separately.
export const FIELDS = {
  project: ["title", "description", "techStack", "githubUrl", "liveUrl", "image", "featured", "status"],
  skill: ["name", "category", "level", "iconUrl"],
  blog: ["title", "content", "tags", "coverImage", "published"],
  settings: ["siteName", "ownerName", "hero", "about", "contact"],
} as const;

const models: Record<Exclude<ChangeKind, "order">, any> = {
  project: Project,
  skill: Skill,
  blog: Blog,
  settings: Settings,
};

export function snapshot(kind: keyof typeof FIELDS, doc: any): Record<string, any> {
  const plain = JSON.parse(JSON.stringify(doc.toObject()));
  return Object.fromEntries(FIELDS[kind].filter((f) => plain[f] !== undefined).map((f) => [f, plain[f]]));
}

// Key order does not matter when comparing
const stable = (value: any): string =>
  Array.isArray(value)
    ? `[${value.map(stable).join(",")}]`
    : value && typeof value === "object"
      ? `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(",")}}`
      : JSON.stringify(value);
export const same = (a: any, b: any) => stable(a) === stable(b);

async function record(entry: {
  client: string;
  kind: ChangeKind;
  targetId: string;
  summary: string;
  before: any;
  after: any;
}) {
  return Change.create(entry);
}

async function list(limit = 30) {
  return Change.find().sort({ createdAt: -1 }).limit(Math.min(Math.max(limit, 1), 100));
}

async function undo(id: string) {
  const change = await Change.findById(id).catch(() => null);
  if (!change) throw new AppError("Change not found", 404);
  if (change.undone) throw new AppError("That change was already undone", 400);
  const stale = () => new AppError("It was edited again after this change, so undoing would lose that edit", 409);

  if (change.kind === "order") {
    const current = (await projectServices.getProjects()).map((p) => String(p._id));
    if (!same(current, change.after)) throw stale();
    await projectServices.reorderProjects(change.before);
  } else {
    const doc = await models[change.kind].findById(change.targetId);
    if (!doc || !same(snapshot(change.kind, doc), change.after)) throw stale();
    if (change.before === null) {
      await doc.deleteOne(); // undoing a creation
    } else {
      for (const field of FIELDS[change.kind]) doc.set(field, change.before[field]);
      await doc.save();
    }
  }
  change.undone = true;
  await change.save();
  return change;
}

export default { record, list, undo };
