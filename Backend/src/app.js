const express = require('express');
const  authRoutes = require('./routes/auth.routes');
const applicationRoutes = require("./routes/application.routes");
const internshipRoutes = require("./routes/internship.routes")
const userRoutes = require("./routes/user.routes")
const cors = require("cors");

const cookieParser = require("cookie-parser");
const { errorHandler } = require('./middleware/error.middleware');

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin:"http://localhost:5173",
    credentials: true
}))


app.use("/api/auth", authRoutes);
app.use("/api/auth", authRoutes);

app.use("/api/application", applicationRoutes)
app.use("/api/internships", internshipRoutes)

app.use("/api/user", userRoutes)

app.use(errorHandler)

module.exports = app;