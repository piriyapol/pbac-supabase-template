export type AuditLogFilters = {
  range?: string;
  search?: string;
  severity?: string;
};

export function applyAuditLogFilters(query: any, filters: AuditLogFilters) {
  const range = filters.range || "24h";
  const severity = filters.severity || "all";
  const search = filters.search || "";

  if (range !== "all") {
    const now = new Date();
    const pastDate = new Date();
    if (range === "15m") pastDate.setMinutes(now.getMinutes() - 15);
    else if (range === "1h") pastDate.setHours(now.getHours() - 1);
    else if (range === "24h") pastDate.setDate(now.getDate() - 1);
    else if (range === "7d") pastDate.setDate(now.getDate() - 7);
    else if (range === "30d") pastDate.setDate(now.getDate() - 30);

    query = query.gte("timestamp", pastDate.toISOString());
  }

  if (severity !== "all") {
    query = query.eq("severity", severity);
  }

  if (search) {
    const q = `%${search}%`;
    query = query.or(`actor_email.ilike.${q},action.ilike.${q},resource_type.ilike.${q},resource_id.ilike.${q},metadata->>reason.ilike.${q}`);
  }

  return query;
}

export function toOcsfAuditLogs(logs: any[]) {
  return logs.map((log) => ({
    activity_id: log.audit_log_id,
    category_name: "Application Activity",
    class_name: "Entity Management",
    time: new Date(log.timestamp).getTime(),
    severity_id: log.severity === "critical" ? 5 : log.severity === "warning" ? 3 : 1,
    severity: log.severity,
    status: log.status,
    actor: {
      user: {
        uuid: log.actor_id,
        email_addr: log.actor_email,
      },
    },
    action: log.action,
    unmapped: {
      resource_type: log.resource_type,
      resource_id: log.resource_id,
      old_values: log.old_values,
      new_values: log.new_values,
      metadata: log.metadata,
      ip_address: log.ip_address,
      user_agent: log.user_agent,
    },
  }));
}

export function toCsvAuditLogs(logs: any[]) {
  const headers = ["timestamp", "actor_email", "action", "resource_type", "resource_id", "severity", "status", "ip_address"];
  const csvRows = [headers.join(",")];

  for (const log of logs) {
    const values = headers.map((header) => {
      const val = log[header] || "";
      const escaped = String(val).replace(/"/g, '""');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(","));
  }

  return csvRows.join("\n");
}
