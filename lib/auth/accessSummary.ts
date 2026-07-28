import type { PolicyDocument, PolicyStatement } from "./pbacEngine";

export type AccessSummaryItem = {
  module: string;
  actions: string[];
  resources: string[];
  scope: "all" | "own" | "same_org_unit" | "created_by_me" | "custom";
  summary: string;
};

function asArray(value: string | string[]) {
  return Array.isArray(value) ? value : [value];
}

function moduleFromStatement(statement: PolicyStatement) {
  const actions = asArray(statement.Action);
  const resources = asArray(statement.Resource);
  const actionModule = actions.find((action) => action !== "*")?.split(":")[0];
  const resourceModule = resources
    .find((resource) => resource.startsWith("arn:pbac-template:"))
    ?.split(":")[2];

  return actionModule || resourceModule || "all";
}

function scopeFromCondition(condition: PolicyStatement["Condition"]) {
  const stringEquals = condition?.StringEquals;
  if (!stringEquals || typeof stringEquals !== "object") {
    return {
      scope: "all" as const,
      summary: "All matching records",
    };
  }

  if (stringEquals["resource:owner_id"] === "${request:user.id}") {
    return {
      scope: "own" as const,
      summary: "Only records owned by this user",
    };
  }

  if (stringEquals["resource:created_by"] === "${request:user.id}") {
    return {
      scope: "created_by_me" as const,
      summary: "Only records created by this user",
    };
  }

  if (stringEquals["resource:organization_unit_id"] === "${request:user.organization_unit_id}") {
    return {
      scope: "same_org_unit" as const,
      summary: "Only records in the same organization unit",
    };
  }

  return {
    scope: "custom" as const,
    summary: "Custom condition",
  };
}

export function summarizePolicyDocuments(policies: PolicyDocument[]): AccessSummaryItem[] {
  const summaries: AccessSummaryItem[] = [];

  for (const policy of policies) {
    for (const statement of policy.Statement || []) {
      if (statement.Effect !== "Allow") continue;

      const scope = scopeFromCondition(statement.Condition);
      const actions = asArray(statement.Action);
      const resources = asArray(statement.Resource);
      const moduleName = moduleFromStatement(statement);

      summaries.push({
        module: moduleName,
        actions,
        resources,
        scope: scope.scope,
        summary: actions.includes("*")
          ? "Full template access"
          : scope.summary,
      });
    }
  }

  return summaries;
}
