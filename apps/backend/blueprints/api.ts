import { api, APIError } from "encore.dev/api";

import { WorkflowBlueprint } from "../shared/types";

interface GetBlueprintResponse {
  blueprint: WorkflowBlueprint;
}

interface ListBlueprintsResponse {
  blueprints: WorkflowBlueprint[];
}

const blueprints = new Map<string, WorkflowBlueprint>();

export const saveBlueprint = api<WorkflowBlueprint, WorkflowBlueprint>(
  { method: "POST", path: "/v1/blueprints", expose: true },
  async (blueprint) => {
    blueprints.set(blueprint.id, blueprint);
    return blueprint;
  }
);

export const getBlueprint = api<{ blueprint_id: string }, GetBlueprintResponse>(
  { method: "GET", path: "/v1/blueprints/:blueprint_id", expose: true },
  async ({ blueprint_id }) => {
    const blueprint = blueprints.get(blueprint_id);
    if (!blueprint) {
      throw APIError.notFound("blueprint not found");
    }

    return { blueprint };
  }
);

export const listBlueprints = api<void, ListBlueprintsResponse>(
  { method: "GET", path: "/v1/blueprints", expose: true },
  async () => {
    return { blueprints: Array.from(blueprints.values()) };
  }
);
