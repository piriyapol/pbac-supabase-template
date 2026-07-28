export const AVAILABLE_MODULES = [
  "auth",
  "users",
  "audit",
  "settings",
  "dashboard",
  "*"
] as const;

export const AVAILABLE_ACTIONS = [
  "*",
  "dashboard:Read",
  "auth:Read", "auth:Write", "auth:Delete",
  "users:Read", "users:Write", "users:Delete",
  "audit:Read", "audit:Export",
  "settings:Read", "settings:Write"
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

  // Audit
  "arn:pbac-template:audit:*",
  "arn:pbac-template:audit:logs",
  "arn:pbac-template:audit:exports",
  
  // Settings
  "arn:pbac-template:settings:*",
  "arn:pbac-template:settings:authorization"
];
