const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/auth.routes");
const applicationRoutes = require("./routes/application.routes");
const internshipRoutes = require("./routes/internship.routes");
const userRoutes = require("./routes/user.routes");
const aiRoutes = require("./routes/ai.routes");
const noticeRoutes = require("./routes/notice.routes");
const statsRoutes = require("./routes/stats.routes");
const prepRoutes = require("./routes/prep.routes");
const tracksRoutes = require("./routes/tracks.routes");
const { errorHandler, notFound } = require("./middleware/error.middleware");

const app = express();
const isProduction = process.env.NODE_ENV === "production";

// Hosts such as Render sit behind one proxy; trusting it gives the real client IP and HTTPS status
if (isProduction) app.set("trust proxy", 1);
app.disable("x-powered-by");

// Comma separated list, e.g. CLIENT_URL=http://localhost:5173
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim());

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(cors({ origin: allowedOrigins, credentials: true, exposedHeaders: ["X-Resume-Pages", "X-Resume-Trimmed", "Content-Disposition"] }));

app.get("/api/health", (req, res) => res.json({ success: true, message: "API is running" }));

app.use("/api/auth", authRoutes);
app.use("/api/application", applicationRoutes);
app.use("/api/internships", internshipRoutes);
app.use("/api/user", userRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/prep", prepRoutes);
app.use("/api/tracks", tracksRoutes);

// In production the built frontend (Frontend/dist) is served from this same server, so the site and
// the API share one address and login cookies stay first-party.
const clientDist = path.resolve(__dirname, "../../Frontend/dist");
if (fs.existsSync(path.join(clientDist, "index.html"))) {
    app.use(express.static(clientDist, { index: false, maxAge: "1h" }));
    // Any page that is not an API call or a file gets the app, and React Router shows the right screen.
    // Missing files (paths ending in .js, .png...) fall through to a 404 instead.
    app.get(/^(?!\/api(\/|$))(?!.*\.[a-z0-9]+$).*/i, (req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
