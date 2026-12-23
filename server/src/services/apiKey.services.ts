import { createHash, randomBytes } from "node:crypto";
import ApiKey from "../models/apiKey.model";
import AppError from "../utils/AppError";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const PREFIX = "pmcp_";

const view = (k: { _id: unknown; name: string; hint: string; createdAt: Date; lastUsedAt?: Date }) => ({
  _id: String(k._id),
  name: k.name,
  hint: k.hint,
  createdAt: k.createdAt,
  lastUsedAt: k.lastUsedAt,
});

async function createKey(name: string) {
  const clean = name.trim();
  if (clean.length < 2 || clean.length > 40) throw new AppError("Name the key (2 to 40 characters)", 400);
  const key = PREFIX + randomBytes(32).toString("base64url");
  const doc = await ApiKey.create({ name: clean, hash: sha256(key), hint: key.slice(-4) });
  // The only time the key itself ever leaves the server
  return { ...view(doc), key };
}

async function listKeys() {
  return (await ApiKey.find().sort({ createdAt: -1 })).map(view);
}

async function revokeKey(id: string) {
  if (!(await ApiKey.findByIdAndDelete(id))) throw new AppError("Key not found", 404);
  return { message: "Key revoked" };
}

async function verifyKey(header: string | undefined) {
  const key = header?.startsWith("Bearer ") ? header.slice(7) : "";
  if (!key.startsWith(PREFIX)) return null;
  return ApiKey.findOneAndUpdate({ hash: sha256(key) }, { lastUsedAt: new Date() });
}

export default { createKey, listKeys, revokeKey, verifyKey };
