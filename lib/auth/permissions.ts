export const AVAILABLE_MODULES = [
  "auth",
  "users",
  "organization-units",
  "audit",
  "example-records",
  "dashboard",
  "*"
] as const;

export const AVAILABLE_ACTIONS = [
  "*",
  "dashboard:Read",
  "auth:Read", "auth:Write", "auth:Delete",
  "users:Read", "users:Write", "users:Delete",
  "organization-units:Read", "organization-units:Write",
  "audit:Read", "audit:Export",
  "example-records:Read", "example-records:Write", "example-records:Delete"
];

export const AVAILABLE_RESOURCES = [
  "*",
  // Dashboard
  "arn:pbac-template:dashboard",
  
  // Auth & Users
  "arn:pbac-template:auth:*",
  "arn:pbac-template:auth:policies",
  "arn:pbac-template:auth:roles",
  "arn:pbac-template:auth:user-assignments",
  "arn:pbac-template:users:*",
  "arn:pbac-template:users:profile",
  "arn:pbac-template:users:list",
  "arn:pbac-template:users:sessions",
  "arn:pbac-template:organization-units:*",
  "arn:pbac-template:organization-units:list",

  // Audit
  "arn:pbac-template:audit:*",
  "arn:pbac-template:audit:logs",
  "arn:pbac-template:audit:exports",
  
  // Example data module
  "arn:pbac-template:example-records:*",
  "arn:pbac-template:example-records:list",
  "arn:pbac-template:example-records:record"
];

export const AVAILABLE_CONDITION_KEYS = [
  "resource:owner_id",
  "resource:created_by",
  "resource:organization_unit_id",
  "request:user.id",
  "request:user.email",
  "request:user.organization_unit_id",
  "request:user.group_ids"
];

export const CONDITION_TEMPLATES = [
  {
    id: "own-records",
    label: "Only records owned by the signed-in user",
    condition: {
      StringEquals: {
        "resource:owner_id": "${request:user.id}"
      }
    }
  },
  {
    id: "created-by-me",
    label: "Only records created by the signed-in user",
    condition: {
      StringEquals: {
        "resource:created_by": "${request:user.id}"
      }
    }
  },
  {
    id: "same-org-unit",
    label: "Only records in the signed-in user's organization unit",
    condition: {
      StringEquals: {
        "resource:organization_unit_id": "${request:user.organization_unit_id}"
      }
    }
  }
];
