const axios = require('axios');
const nodemailer = require('nodemailer');
const twilio = require('twilio');

const twilioClient = twilio(
process.env.TWILIO_ACCOUNT_SID,
process.env.TWILIO_AUTH_TOKEN
);

const emailTransporter = nodemailer.createTransport({
service: 'gmail',
auth: {
user: process.env.GMAIL_USER,
pass: process.env.GMAIL_PASSWORD
}
});

async function notifyViaEmail(lead) {
try {
const businessPhone = process.env.BUSINESS_PHONE || '(562) 760-3741';
const businessName = process.env.BUSINESS_NAME || 'Expert Mobile Detailing';

const emailHtml = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
<h2 style="color: #2c3e50;">🔥 NEW LEAD ALERT - ${lead.priority} PRIORITY</h2>

<div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
<h3 style="margin: 0 0 10px 0; color: #2c3e50;">${lead.name}</h3>
<p style="margin: 5px 0;"><strong>📱 Phone:</strong> ${lead.phone}</p>
<p style="margin: 5px 0;"><strong>📧 Email:</strong> ${lead.email}</p>
<p style="margin: 5px 0;"><strong>🚗 Vehicle:</strong> ${lead.vehicle}</p>
<p style="margin: 5px 0;"><strong>🛁 Service:</strong> ${lead.serviceType}</p>
<p style="margin: 5px 0;"><strong>💰 Budget:</strong> $${lead.budget}</p>
<p style="margin: 5px 0;"><strong>⏰ Timeline:</strong> ${lead.timeline}</p>
<p style="margin: 5px 0;"><strong>📍 Location:</strong> ${lead.location}</p>
</div>

<div style="background: #e8f4f8; padding: 15px; border-radius: 5px; margin: 15px 0;">
<h4 style="margin: 0 0 10px 0; color: #2980b9;">Qualification Score</h4>
<p style="margin: 5px 0;"><strong>Score:</strong> ${lead.qualificationScore}/100</p>
<p style="margin: 5px 0;"><strong>Status:</strong> ${lead.qualificationStatus}</p>
</div>

<p style="margin-top: 20px; font-size: 14px; color: #555;">
<strong>Action:</strong> Call ${lead.name} within 2 hours!
</p>

<hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
<p style="font-size: 12px; color: #999; margin: 0;">
${businessName} | ${businessPhone}
</p>
</div>
`;

const result = await emailTransporter.sendMail({
from: process.env.GMAIL_USER,
to: process.env.OWNER_EMAIL,
subject: `🔥 NEW ${lead.priority} PRIORITY LEAD - ${lead.name} (${lead.serviceType})`,
html: emailHtml
});

console.log(`📧 Notification email sent: ${result.messageId}`);
return { success: true, messageId: result.messageId };

} catch (error) {
console.error(`❌ Notification email failed:`, error.message);
return { success: false, error: error.message };
}
}

async function notifyViaSMS(lead) {
try {
if (lead.priority !== 'HIGH' && lead.priority !== 'CRITICAL') {
console.log(`⚠️ SMS skipped (${lead.priority} priority)`);
return { success: false, reason: 'Not high priority' };
}

if (!process.env.OWNER_PHONE) {
console.log(`⚠️ No owner phone configured, skipping SMS`);
return { success: false, reason: 'No phone configured' };
}

const message = `🔥 NEW LEAD: ${lead.name} - ${lead.serviceType} ($${lead.budget}) - Timeline: ${lead.timeline}. Call: ${lead.phone}`;

const result = await twilioClient.messages.create({
body: message,
from: process.env.TWILIO_PHONE,
to: process.env.OWNER_PHONE
});

console.log(`📱 Notification SMS sent: ${result.sid}`);
return { success: true, messageId: result.sid };

} catch (error) {
console.error(`❌ Notification SMS failed:`, error.message);
return { success: false, error: error.message };
}
}

async function notifyYou(lead) {
console.log(`\n🔔 Sending notifications about ${lead.name}...`);

const emailResult = await notifyViaEmail(lead);
const smsResult = await notifyViaSMS(lead);

return {
email: emailResult,
sms: smsResult,
timestamp: new Date().toISOString()
};
}

module.exports = {
notifyYou,
notifyViaEmail,
notifyViaSMS
};