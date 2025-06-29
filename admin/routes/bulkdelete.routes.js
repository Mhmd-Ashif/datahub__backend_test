const express = require("express");
const router = express.Router();
const { bulkDeleteLeaves } = require("../controllers/bulkdelete.controller");

router.delete("/", bulkDeleteLeaves);

module.exports = router;
