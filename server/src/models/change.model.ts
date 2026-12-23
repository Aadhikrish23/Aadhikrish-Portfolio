import mongoose, { Document } from "mongoose";

export type ChangeKind = "project" | "skill" | "blog" | "settings" | "order";

export interface IChange extends Document {
  client: string;
  kind: ChangeKind;
  targetId: string;
  summary: string;
  before: any;
  after: any;
  undone: boolean;
  createdAt: Date;
}

// Everything written through MCP, with enough to put it back.
const changeSchema = new mongoose.Schema<IChange>(
  {
    client: { type: String, required: true },
    kind: { type: String, required: true },
    targetId: { type: String, default: "" },
    summary: { type: String, required: true },
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
    undone: { type: Boolean, default: false },
  },
  { timestamps: true, minimize: false },
);

export default mongoose.model<IChange>("Change", changeSchema);
