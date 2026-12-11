const express = require("express");
const { getPublicStats, getFeaturedInternships } = require("../controller/stats.controller");

const router = express.Router();

router.get("/", getPublicStats);
router.get("/featured", getFeaturedInternships);

module.exports = router;
