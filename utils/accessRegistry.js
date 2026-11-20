/**
 * Single source of truth for every "tab" a user can be given access to.
 *
 * Each entry is stored on the Staff document as { view, canView, canEdit }.
 *   view        – the key below (kept identical to the keys already stored)
 *   canView     – the tab is visible / usable
 *   canEdit     – only for tabs with supportsEdit: true
 *                 (website tabs: may change content;
 *                  accessManagement: may configure other users' access)
 *
 * Adding a tab later = add one line here (and in the frontend copy
 * fe/src/utils/accessRegistry.js). Existing staff documents do not need a
 * migration: normalizeAccess() fills in anything they are missing.
 */

const GROUPS = [
  {
    id: "dashboard",
    label: "Home dashboard",
    description: "Therapy and assessment buttons on the staff home page",
  },
  {
    id: "website",
    label: "Website portal",
    description: "Public-website tools (opens in its own tab)",
  },
  {
    id: "superAdmin",
    label: "Super Admin panel",
    description: "Left-hand menu of the Super Admin panel",
  },
];

const TABS = [
  // ── Home dashboard ───────────────────────────────────────────────
  { key: "templateCase", label: "Template Case", group: "dashboard" },
  { key: "physioTherapy", label: "Physiotherapy", group: "dashboard" },
  { key: "occupational", label: "Occupational Therapy", group: "dashboard" },
  {
    key: "speechLanguage",
    label: "Speech & Language Profile",
    group: "dashboard",
  },
  { key: "assessments", label: "Assessments", group: "dashboard" },
  { key: "specialEducation", label: "Special Education", group: "dashboard" },
  {
    key: "growthAndDevelopment",
    label: "Growth & Development",
    group: "dashboard",
  },

  // ── Website portal ───────────────────────────────────────────────
  { key: "website", label: "Website portal", group: "website" },
  {
    key: "contactForm",
    label: "Contact Form",
    group: "website",
    supportsEdit: true,
  },
  {
    key: "newsletter",
    label: "Newsletter",
    group: "website",
    supportsEdit: true,
  },
  {
    key: "feedback",
    label: "Feedback",
    group: "website",
    supportsEdit: true,
  },
  { key: "gallery", label: "Gallery", group: "website", supportsEdit: true },

  // ── Super Admin panel (same order as its sidebar) ────────────────
  { key: "donations", label: "Donations", group: "superAdmin" },
  { key: "vouchers", label: "Vouchers", group: "superAdmin" },
  { key: "studentMaster", label: "Student Master", group: "superAdmin" },
  { key: "editStudentFee", label: "Edit Student Fee", group: "superAdmin" },
  { key: "feeManagement", label: "Fee Management", group: "superAdmin" },
  { key: "staffManagement", label: "Staff Management", group: "superAdmin" },
  {
    key: "templateCaseManagement",
    label: "Template Case (admin)",
    group: "superAdmin",
  },
  {
    key: "bonafideManagement",
    label: "Bonafide Management",
    group: "superAdmin",
  },
  {
    key: "feeConcessionManagement",
    label: "Fee Concession",
    group: "superAdmin",
  },
  {
    key: "notificationManagement",
    label: "Notifications",
    group: "superAdmin",
  },
  {
    key: "accessManagement",
    label: "Access Management",
    group: "superAdmin",
    supportsEdit: true,
    // For this tab "edit" means "may configure other users' access".
    editLabel: "Can configure others",
  },
];

const TAB_BY_KEY = new Map(TABS.map((t) => [t.key, t]));
const isKnownTab = (key) => TAB_BY_KEY.has(key);
const supportsEdit = (key) => !!TAB_BY_KEY.get(key)?.supportsEdit;

/**
 * Turn whatever is stored (possibly missing tabs, unknown keys, duplicates)
 * into a complete list in registry order. Unknown keys are dropped; the first
 * entry wins for duplicates; canEdit only survives where it is meaningful.
 */
function normalizeAccess(stored) {
  const seen = new Map();
  for (const e of Array.isArray(stored) ? stored : []) {
    if (e && typeof e.view === "string" && !seen.has(e.view)) {
      seen.set(e.view, e);
    }
  }
  return TABS.map((t) => {
    const e = seen.get(t.key);
    const canView = e?.canView === true;
    return {
      view: t.key,
      canView,
      canEdit: canView && !!t.supportsEdit && e?.canEdit === true,
    };
  });
}

/** Everything on – what the Super Admin (Admin collection) effectively has. */
function fullAccess() {
  return TABS.map((t) => ({
    view: t.key,
    canView: true,
    canEdit: !!t.supportsEdit,
  }));
}

const accessMap = (list) => new Map(list.map((e) => [e.view, e]));

module.exports = {
  GROUPS,
  TABS,
  isKnownTab,
  supportsEdit,
  normalizeAccess,
  fullAccess,
  accessMap,
};
