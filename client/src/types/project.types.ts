export type ProjectStatus = "planned" | "in-progress" | "completed" | "live";

export interface Project {
  _id: string;
  title: string;
  slug: string;
  description: string;
  techStack: string[];
  githubUrl?: string;
  liveUrl?: string;
  image?: string;
  featured: boolean;
  status?: ProjectStatus | "";
  order?: number;
}
export interface ParsedDescription  {
  description: string;
  problem: string;
  solution: string;
  features: string;
};