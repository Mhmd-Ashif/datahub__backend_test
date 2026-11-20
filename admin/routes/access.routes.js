const express = require("express");
const router = express.Router();
const accessService = require("../services/access.service");
const { GROUPS, TABS } = require("../../utils/accessRegistry");
const {
  requireAuth,
  requireAccessViewer,
  requireAccessManager,
} = require("../../middlewares/requireAuth");

const send = (res, r) => res.status(r.status).json(r.body);
const serverError = (res, err) => {
  console.error("[access]", err);
  res
    .status(500)
    .json({ error: "Something went wrong.", message: "Something went wrong." });
};

// Who am I and what may I open? (used by the Super Admin menu, navbar, etc.)
router.get("/me", requireAuth, (req, res) => {
  res.json(accessService.me(req.auth));
});

// The full list of tabs, grouped – drives the editor.
router.get("/registry", requireAuth, (_req, res) => {
  res.json({ groups: GROUPS, tabs: TABS });
});

// Every staff member with their access summary.
router.get("/staff", requireAccessViewer, async (req, res) => {
  try {
    res.json({
      actor: accessService.me(req.auth),
      staff: await accessService.listStaff(req.auth),
    });
  } catch (err) {
    serverError(res, err);
  }
});

// One staff member: full access, what the caller may not change, recent history.
router.get("/staff/:staffId", requireAccessViewer, async (req, res) => {
  try {
    send(res, await accessService.getStaff(req.auth, req.params.staffId));
  } catch (err) {
    serverError(res, err);
  }
});

// Save one staff member's access.
router.put("/staff/:staffId", requireAccessManager, async (req, res) => {
  try {
    send(
      res,
      await accessService.updateStaffAccess({
        actor: req.auth,
        staffId: req.params.staffId,
        entries: req.body?.access,
      }),
    );
  } catch (err) {
    serverError(res, err);
  }
});

module.exports = router;
