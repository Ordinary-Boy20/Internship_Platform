const express = require("express");
const { authMiddleware, roleMiddleware } = require("../middleware/auth.middleware");
const { listNotices, createNotice, deleteNotice } = require("../controller/notice.controller");

const router = express.Router();

// Notices are public information for the campus, so reading needs no login
router.get("/", listNotices);
router.post("/", authMiddleware, roleMiddleware("admin"), createNotice);
router.delete("/:id", authMiddleware, roleMiddleware("admin"), deleteNotice);

module.exports = router;
