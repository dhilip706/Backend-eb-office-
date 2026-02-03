require("dotenv").config();

const twilio = require("twilio");

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

const client = twilio(accountSid, authToken);

const FROM = process.env.TWILIO_FROM; // Twilio number

/* =========================
   PHONE GROUPS
========================= */
const OWNER = process.env.OWNER_PHONE;
const EB_PERSON = process.env.EB_PHONE;
const YOU = process.env.YOU_PHONE;

module.exports = async function sendSMS(message, target = "BOTH") {
  let recipients = [];
  
  if (target === "YOU") {
    recipients = [YOU];
  }

  if (target === "BRO") {
    recipients = [YOU, EB_PERSON];
  }

  if (target === "BOTH") {
    recipients = [OWNER, EB_PERSON];
  }

  if (target === "EB_ONLY") {
    recipients = [EB_PERSON];
  }

  if (target === "ALL") {
    recipients = [YOU, OWNER, EB_PERSON];
  }

  for (const to of recipients) {
    try {
      await client.messages.create({
        body: message,
        from: FROM,
        to,
      });
      console.log("📩 SMS sent to", to);
    } catch (err) {
      console.error("❌ SMS failed", to, err.message);
    }
  }
};
