import mongoose, { Document } from "mongoose";

export interface IApiKey extends Document {
  name: string;
  hash: string;
  hint: string;
  lastUsedAt?: Date;
  createdAt: Date;
}

// Keys that let an AI assistant edit the site. Only the hash is stored.
const apiKeySchema = new mongoose.Schema<IApiKey>(
  {
    name: { type: String, required: true },
    hash: { type: String, required: true, unique: true },
    hint: { type: String, required: true },
    lastUsedAt: Date,
  },
  { timestamps: true },
);

export default mongoose.model<IApiKey>("ApiKey", apiKeySchema);
