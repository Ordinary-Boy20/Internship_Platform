const userModel = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { BRANCHES } = require("../config/constants");
const { parseCollegeEmail, COLLEGE_EMAIL_HINT } = require("../utils/collegeEmail");
const { emailEnabled } = require("../utils/mailer");
const otpService = require("../services/otp.service");

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SEVEN_DAYS_MS,
});

const signToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

const normaliseEmail = (email) => String(email).trim().toLowerCase();

const cleanSkills = (skills) => {
    if (!Array.isArray(skills)) return [];
    return skills
        .filter((s) => typeof s === "string")
        .map((s) => s.trim())
        .filter(Boolean);
};

// Tells the register page whether to ask for an emailed code
function registerOptions(req, res) {
    return res.status(200).json({ success: true, data: { codeRequired: emailEnabled() } });
}

async function sendRegisterCode(req, res) {
    try {
        if (!emailEnabled()) return res.status(400).json({ success: false, message: "Email codes are not set up on this server" });
        const college = parseCollegeEmail(req.body?.email);
        if (!college) return res.status(400).json({ success: false, message: COLLEGE_EMAIL_HINT });
        if (await userModel.findOne({ email: college.email })) {
            return res.status(409).json({ success: false, message: "User already exists" });
        }
        await otpService.requestCode(college.email);
        return res.status(200).json({ success: true, message: `A code was sent to ${college.email}. Check your spam folder too.` });
    } catch (err) {
        if (err.statusCode) return res.status(err.statusCode).json({ success: false, message: err.message });
        console.error(err);
        return res.status(500).json({ success: false, message: "Something went wrong" });
    }
}

async function registerUser(req, res) {
    try {
        const { name, email, password, cgpa, branch, skills, role, adminCode, rollNumber } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: "Name, email and password are required" });
        }

        if (String(password).length < 6) {
            return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
        }

        // Admins can only be created with the secret ADMIN_SIGNUP_CODE set on the server.
        const userRole = role === "admin" ? "admin" : "student";
        if (userRole === "admin") {
            if (!process.env.ADMIN_SIGNUP_CODE || adminCode !== process.env.ADMIN_SIGNUP_CODE) {
                return res.status(403).json({ success: false, message: "Invalid admin code" });
            }
        }

        let studentData = {};
        if (userRole === "student") {
            // Students must use their college address; the enrollment number in it is their roll number.
            const college = parseCollegeEmail(email);
            if (!college) {
                return res.status(400).json({ success: false, message: COLLEGE_EMAIL_HINT });
            }
            if (cgpa === undefined || cgpa === "" || !branch) {
                return res.status(400).json({ success: false, message: "CGPA and branch are required for students" });
            }
            const numericCgpa = Number(cgpa);
            if (Number.isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 10) {
                return res.status(400).json({ success: false, message: "CGPA must be between 0 and 10" });
            }
            if (!BRANCHES.includes(branch)) {
                return res.status(400).json({ success: false, message: "Invalid branch" });
            }
            studentData = { cgpa: numericCgpa, branch, skills: cleanSkills(skills), rollNumber: college.enrollment };
        }

        const normalisedEmail = userRole === "student" ? parseCollegeEmail(email).email : normaliseEmail(email);
        const userExist = await userModel.findOne({ email: normalisedEmail });
        if (userExist) {
            return res.status(409).json({ success: false, message: "User already exists" });
        }

        // When email is set up, a student must show they can read the college inbox. Checked last, so a form
        // mistake does not use up the code. (Admins are protected by the admin code instead.)
        if (userRole === "student" && emailEnabled()) {
            try {
                await otpService.useCode(normalisedEmail, req.body.code);
            } catch (err) {
                if (!err.statusCode) throw err;
                return res.status(err.statusCode).json({ success: false, message: err.message });
            }
        }

        const hash = await bcrypt.hash(password, 10);

        const user = await userModel.create({
            name: String(name).trim(),
            email: normalisedEmail,
            password: hash,
            role: userRole,
            ...studentData,
        });

        res.cookie("token", signToken(user._id), cookieOptions());

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: user,
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Error in registerUser" });
    }
}

async function loginUser(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: "Email and password are required" });
        }

        // password is excluded by default in the schema, so ask for it explicitly
        const user = await userModel.findOne({ email: normaliseEmail(email) }).select("+password");

        const match = user ? await bcrypt.compare(password, user.password) : false;
        if (!match) {
            return res.status(401).json({ success: false, message: "Invalid email or password" });
        }

        res.cookie("token", signToken(user._id), cookieOptions());

        return res.status(200).json({
            success: true,
            message: "User logged in successfully",
            data: user,
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Error in loginUser" });
    }
}

async function logoutUser(req, res) {
    res.clearCookie("token", { httpOnly: true, sameSite: "lax" });
    return res.status(200).json({ success: true, message: "Logged out" });
}

// Used by the frontend on page load to restore the logged-in user
async function getCurrentUser(req, res) {
    return res.status(200).json({ success: true, data: req.user });
}

module.exports = {
    registerOptions,
    sendRegisterCode,
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
};
