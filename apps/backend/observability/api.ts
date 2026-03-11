import { api } from "encore.dev/api";

export const health = api<void, { status: string }>(
  { method: "GET", path: "/health", expose: true },
  async () => ({ status: "ok" })
);
