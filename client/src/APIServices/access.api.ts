import apiClient from "../utils/axios";
import type { ApiResponse } from "../types/api.types";

export interface AccessKey {
  _id: string;
  name: string;
  hint: string;
  createdAt: string;
  lastUsedAt?: string;
}

export interface AssistantChange {
  _id: string;
  client: string;
  summary: string;
  undone: boolean;
  createdAt: string;
}

const getKeys = async (): Promise<ApiResponse<AccessKey[]>> => (await apiClient.get("/access/keys")).data;
const createKey = async (name: string): Promise<ApiResponse<AccessKey & { key: string }>> =>
  (await apiClient.post("/access/keys", { name })).data;
const revokeKey = async (id: string) => (await apiClient.delete(`/access/keys/${id}`)).data;
const getChanges = async (): Promise<ApiResponse<AssistantChange[]>> => (await apiClient.get("/access/changes")).data;
const undoChange = async (id: string) => (await apiClient.post(`/access/changes/${id}/undo`)).data;

export default { getKeys, createKey, revokeKey, getChanges, undoChange };
