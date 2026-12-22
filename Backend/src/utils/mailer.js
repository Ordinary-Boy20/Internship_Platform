// Sends email through Brevo's web API. (Render's free services block the SMTP ports, so SMTP cannot be used.)
// Needs BREVO_API_KEY and BREVO_SENDER_EMAIL (an address verified in the Brevo account).
const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

const emailEnabled = () => Boolean(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL);

async function sendEmail({ to, subject, text }) {
    const res = await fetch(BREVO_URL, {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
            sender: { email: process.env.BREVO_SENDER_EMAIL, name: process.env.BREVO_SENDER_NAME || "NITA Internship Portal" },
            to: [{ email: to }],
            subject,
            textContent: text,
        }),
        signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
        // Brevo's reason (unverified sender, blocked IP...) is for the server log only; it holds no key or code
        const reason = await res.json().catch(() => ({}));
        throw new Error(`Brevo refused the email (${res.status}): ${String(reason.message || "").slice(0, 200)}`);
    }
}

module.exports = { emailEnabled, sendEmail };
