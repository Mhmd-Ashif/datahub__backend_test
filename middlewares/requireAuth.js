const { Admin, Staff } = require("../models/models");
const { verifyToken, pwFingerprint } = require("../utils/authToken");
const { normalizeAccess, fullAccess } = require("../utils/accessRegistry");

/**
 * Bearer-token authentication + role guards.
 *
 *   requireAuth          – any logged-in user
 *   requireAdmin         – logged-in Admin-collection user (the Super Admin area)
 *   requireSelf          – logged-in staff member whose id === :staffId
 *   requireAdminOrSelf   – either of the above
 *   requireTab(key)      – admin, or staff granted that tab in Access Management
 *   requireTabOrSelf(key)– the above, or the staff member themselves
 *   requireManager       – admin, or staff in a management role (the same roles
 *                          the frontend AdminRoute lets into the admin area)
 *   requireAccessViewer  – admin, or staff granted "Access Management" (view)
 *   requireAccessManager – admin, or staff granted "Access Management" (edit)
 *
 * On success `req.auth = { id, kind: "admin" | "staff", name, role, access }`
 * where `access` is the caller's complete, normalised permission list read
 * fresh from the database on every request (so a revoke takes effect at once,
 * not when the token expires). Use `req.auth.name` for audit fields – never
 * trust a name sent by the client.
 *
 * This is separate from (and does not change) the legacy checkToken
 * middleware used by other routes.
 */

const deny = (res, status, error) =>
  res.status(status).json({ error, message: error });

async function authenticate(req, res) {
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || "");
  if (!m) {
    deny(res, 401, "Authentication required. Please log out and log in again.");
    return null;
  }

  let payload;
  try {
    payload = verifyToken(m[1]);
  } catch (err) {
    console.error("[auth]", err.message);
    deny(res, 500, "Server authentication is not configured.");
    return null;
  }
  if (!payload) {
    deny(
      res,
      401,
      "Your session is invalid or has expired. Please log in again.",
    );
    return null;
  }

  const Model =
    payload.k === "admin" ? Admin : payload.k === "staff" ? Staff : null;
  if (!Model) {
    deny(
      res,
      401,
      "Your session is invalid or has expired. Please log in again.",
    );
    return null;
  }

  const user = await Model.findById(payload.sub)
    .select("password userName username isActive role access")
    .lean();
  // user removed, or password changed since the token was issued
  if (!user || pwFingerprint(user.password) !== payload.pv) {
    deny(
      res,
      401,
      "Your session is invalid or has expired. Please log in again.",
    );
    return null;
  }
  if (payload.k === "staff" && user.isActive === false) {
    deny(res, 403, "Your account is inactive.");
    return null;
  }

  return {
    id: String(user._id),
    kind: payload.k,
    name: user.userName || user.username || "",
    role: user.role || "",
    // The Admin-collection user is the Super Admin: everything is on.
    access: payload.k === "admin" ? fullAccess() : normalizeAccess(user.access),
  };
}

const guard = (allow) => async (req, res, next) => {
  try {
    const auth = await authenticate(req, res);
    if (!auth) return; // response already sent
    if (!allow(auth, req))
      return deny(res, 403, "You are not allowed to do this.");
    req.auth = auth;
    next();
  } catch (err) {
    console.error("[auth]", err);
    deny(res, 500, "Authentication failed");
  }
};

const MANAGER_ROLES = [
  "principal",
  "headOfPhysioTherapy",
  "headOfTeacherAssistant",
];
const isAdmin = (a) => a.kind === "admin";
const isManager = (a) =>
  a.kind === "admin" || (a.kind === "staff" && MANAGER_ROLES.includes(a.role));
const isSelf = (a, req) => a.kind === "staff" && a.id === req.params.staffId;
const hasTab = (a, key, field = "canView") =>
  a.kind === "admin" ||
  a.access.some((e) => e.view === key && e[field] === true);
const hasAccessTab = (a, field) => hasTab(a, "accessManagement", field);

module.exports = {
  requireAuth: guard(() => true),
  requireAccessViewer: guard((a) => hasAccessTab(a, "canView")),
  requireAccessManager: guard((a) => hasAccessTab(a, "canEdit")),
  // admin (Admin collection) OR a staff-collection user who was granted this
  // tab in Access Management – e.g. requireTab("staffManagement")
  requireTab: (key) => guard((a) => hasTab(a, key)),
  requireTabOrSelf: (key) =>
    guard((a, req) => hasTab(a, key) || isSelf(a, req)),
  requireAdmin: guard(isAdmin),
  requireSelf: guard(isSelf),
  requireAdminOrSelf: guard((a, req) => isAdmin(a) || isSelf(a, req)),
  requireManager: guard(isManager),
};
