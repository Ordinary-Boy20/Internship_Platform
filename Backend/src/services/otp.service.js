const crypto = require("crypto");
const EmailOtp = require("../models/emailOtp.model");
const { sendEmail } = require("../utils/mailer");
const otp = require("../utils/otp");
const { createError } = require("../utils/httpError");

async function requestCode(email, now = Date.now()) {
    const record = await EmailOtp.findOne({ email }).lean();
    const blocked = otp.sendBlock(record, now);
    if (blocked) throw createError(429, blocked);
    const today = await EmailOtp.aggregate([{ $match: { windowStart: { $gt: new Date(now - otp.DAY_MS) } } }, { $group: { _id: null, n: { $sum: "$sentCount" } } }]);
    if ((today[0]?.n || 0) >= otp.SERVER_CODES_PER_DAY) throw createError(429, "No more codes can be sent today. Try again tomorrow.");

    const code = otp.newCode();
    const sameDay = record && now - record.windowStart.getTime() < otp.DAY_MS;
    const windowStart = sameDay ? record.windowStart : new Date(now);
    // Sent first, so a failed email does not use up the student's tries
    try {
        await sendEmail({
            to: email,
            subject: "Your NITA Internship Portal code",
            text: `Your code is ${code}. It expires in ${otp.CODE_MINUTES} minutes.\n\nIf you did not try to register, ignore this email.`,
        });
    } catch (err) {
        console.error(err.message);
        throw createError(502, "The code could not be emailed. Try again in a few minutes.");
    }
    await EmailOtp.updateOne({ email }, {
        $set: {
            codeHash: otp.hashCode(email, code), expiresAt: new Date(now + otp.CODE_MINUTES * 60000), attempts: 0,
            lastSentAt: new Date(now), sentCount: (sameDay ? record.sentCount : 0) + 1, windowStart,
            purgeAt: new Date(windowStart.getTime() + otp.DAY_MS),
        },
    }, { upsert: true });
}

// Throws unless the code is right. A right code is used up.
async function useCode(email, code) {
    if (!/^\d{6}$/.test(String(code || ""))) throw createError(400, "Enter the 6-digit code from your email");
    // The try is counted before the comparison, in one step, so parallel guesses cannot get extra tries
    const record = await EmailOtp.findOneAndUpdate(
        { email, codeHash: { $ne: "" }, expiresAt: { $gt: new Date() }, attempts: { $lt: otp.MAX_ATTEMPTS } },
        { $inc: { attempts: 1 } }, { returnDocument: "after" },
    ).lean();
    if (!record) throw createError(400, "That code has expired or was tried too often. Ask for a new one.");
    if (!crypto.timingSafeEqual(Buffer.from(record.codeHash), Buffer.from(otp.hashCode(email, String(code))))) throw createError(400, "That code is not right");
    // Only the request that empties the hash has used the code
    const used = await EmailOtp.updateOne({ email, codeHash: record.codeHash }, { $set: { codeHash: "" } });
    if (used.modifiedCount !== 1) throw createError(400, "That code was already used. Ask for a new one.");
}

module.exports = { requestCode, useCode };
