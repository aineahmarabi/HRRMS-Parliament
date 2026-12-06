/** Human labels, categories and sensitivity for every action the app records. Pure data: safe on client and server. */
export type AuditCategory = "security" | "records" | "placements" | "documents" | "attendance" | "admin" | "exports";

export const CATEGORY_LABEL: Record<AuditCategory, string> = {
  security: "Sign-in & security", records: "Trainee records", placements: "Placements", documents: "Documents",
  attendance: "Attendance & evaluations", admin: "Administration", exports: "Exports & prints",
};

type Def = { label: string; category: AuditCategory; /** personal-data access or a security-relevant event */ sensitive?: boolean; tone?: "neutral" | "critical" | "attention" | "success" };

export const ACTIONS: Record<string, Def> = {
  LOGIN: { label: "Signed in", category: "security", tone: "success" },
  LOGOUT: { label: "Signed out", category: "security" },
  LOGIN_FAILED: { label: "Failed sign-in", category: "security", sensitive: true, tone: "critical" },
  LOGIN_BLOCKED: { label: "Sign-in blocked (account locked)", category: "security", sensitive: true, tone: "critical" },
  PASSWORD_CHANGE: { label: "Changed own password", category: "security", sensitive: true, tone: "attention" },
  PASSWORD_RESET: { label: "Password reset by administrator", category: "security", sensitive: true, tone: "attention" },
  ACTIVATE: { label: "Activated", category: "admin", tone: "success" },
  DEACTIVATE: { label: "Deactivated", category: "admin", sensitive: true, tone: "attention" },

  VIEW_NATIONAL_ID: { label: "Viewed full national ID", category: "records", sensitive: true, tone: "attention" },
  ARCHIVE: { label: "Archived trainee", category: "records", sensitive: true, tone: "attention" },
  RESTORE: { label: "Restored trainee", category: "records" },
  IMPORT: { label: "Bulk import", category: "records", sensitive: true },
  PHOTO_UPLOAD: { label: "Uploaded photo", category: "records" },

  TRANSFER: { label: "Transferred placement", category: "placements" },
  EXTEND: { label: "Extended placement", category: "placements" },
  EXIT: { label: "Recorded exit", category: "placements", tone: "attention" },
  ASSIGN_SUPERVISOR: { label: "Assigned supervisor", category: "placements" },

  UPLOAD_REQUESTED: { label: "Requested document upload", category: "documents" },
  DOC_UPLOAD: { label: "Uploaded document", category: "documents" },
  DOC_DOWNLOAD: { label: "Downloaded document", category: "documents", sensitive: true, tone: "attention" },
  DOC_DELETE: { label: "Deleted document", category: "documents", sensitive: true, tone: "critical" },

  ATTENDANCE: { label: "Marked attendance", category: "attendance" },

  EXPORT: { label: "Exported report", category: "exports", sensitive: true, tone: "attention" },
  PRINT_LETTER: { label: "Printed placement letter", category: "exports" },
  PRINT_CERTIFICATE: { label: "Printed certificate", category: "exports" },

  CREATE: { label: "Created", category: "records", tone: "success" },
  UPDATE: { label: "Updated", category: "records" },
};

/** CREATE/UPDATE belong to whatever they touched, so classify by entity. */
const ENTITY_CATEGORY: Record<string, AuditCategory> = {
  Trainee: "records", TraineeNote: "records", Placement: "placements", TraineeDocument: "documents",
  Evaluation: "attendance", Department: "admin", Cohort: "admin", User: "admin", Setting: "admin", Report: "exports",
};

export const ENTITY_LABEL: Record<string, string> = {
  Trainee: "Trainee", TraineeNote: "Note", Placement: "Placement", TraineeDocument: "Document", Evaluation: "Evaluation",
  Department: "Department", Cohort: "Cohort", User: "User account", Setting: "Setting", Report: "Report",
};

export function describeAction(action: string, entity: string): Def & { category: AuditCategory } {
  const base = ACTIONS[action] ?? { label: action.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()), category: "records" as AuditCategory };
  if (action === "CREATE" || action === "UPDATE") {
    const e = ENTITY_LABEL[entity] ?? entity;
    return { ...base, label: `${action === "CREATE" ? "Created" : "Updated"} ${e.toLowerCase()}`, category: ENTITY_CATEGORY[entity] ?? base.category, sensitive: entity === "User" || entity === "Setting" };
  }
  if ((action === "ACTIVATE" || action === "DEACTIVATE") ) return { ...base, label: `${base.label} ${(ENTITY_LABEL[entity] ?? entity).toLowerCase()}` };
  return base;
}

/** Actions belonging to a category (CREATE/UPDATE are matched by entity in the query). */
export function actionsInCategory(cat: AuditCategory): string[] {
  return Object.entries(ACTIONS).filter(([a, d]) => d.category === cat && a !== "CREATE" && a !== "UPDATE").map(([a]) => a);
}
export function entitiesInCategory(cat: AuditCategory): string[] {
  return Object.entries(ENTITY_CATEGORY).filter(([, c]) => c === cat).map(([e]) => e);
}
export const SENSITIVE_ACTIONS = Object.entries(ACTIONS).filter(([, d]) => d.sensitive).map(([a]) => a);
