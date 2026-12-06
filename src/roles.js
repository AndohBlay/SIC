export const ROLE_LABEL = {
  super_admin: "Super admin",
  admin: "Admin",
  treasurer: "Treasurer",
  viewer: "Viewer",
};

export const isStaff = (user) => user.role === "super_admin" || user.role === "admin";
export const canWrite = (user) => user.role !== "viewer";

// Mirrors the server rules: super admins manage everyone, admins manage treasurers and viewers.
export const canManage = (actor, targetRole) =>
  actor.role === "super_admin" || (actor.role === "admin" && (targetRole === "treasurer" || targetRole === "viewer"));

export const rolesFor = (actor) =>
  actor.role === "super_admin" ? ["super_admin", "admin", "treasurer", "viewer"] : ["treasurer", "viewer"];
