const axios = require('axios');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const templates = require('../config/templates.json');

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

function personalizeTemplate(template, lead) {
let message = template;

message = message.replace(/{name}/g, lead.name || 'valued customer');
message = message.replace(/{service}/g, lead.serviceType || 'our services');
message = message.replace(/{vehicle}/g, lead.vehicle || 'your vehicle');
message = message.replace(/{budget_min}/g, lead.budget * 0.8 || '');
message = message.replace(/{budget_max}/g, lead.budget || '');
message = message.replace(/{timeline}/g, lead.timeline || '');
message = message.replace(/{business_name}/g, process.env.BUSINESS_NAME || 'Expert Mobile Detailing');
message = message.replace(/{phone}/g, process.env.BUSINESS_PHONE || '(562) 760-3741');

return message;
}

async function sendSMS(lead) {
try {
if (!lead.phone) {
console.log(`⚠️ No phone number for ${lead.name}, skipping SMS`);
return { success: false, reason: 'No phone number' };
}

const message = personalizeTemplate(templates.sms, lead);

const result = await twilioClient.messages.create({
body: message,
from: process.env.TWILIO_PHONE,
to: lead.phone
});

console.log(`📱 SMS sent to ${lead.phone}: ${result.sid}`);
return { success: true, messageId: result.sid };

} catch (error) {
console.error(`❌ SMS failed for ${lead.name}:`, error.message);
return { success: false, error: error.message };
}
}

async function sendEmail(lead) {
try {
if (!lead.email) {
console.log(`⚠️ No email for ${lead.name}, skipping email`);
return { success: false, reason: 'No email' };
}

const subject = personalizeTemplate(templates.emailSubject, lead);
const body = personalizeTemplate(templates.emailBody, lead);

const result = await emailTransporter.sendMail({
from: process.env.GMAIL_USER,
to: lead.email,
subject: subject,
html: `<p>${body.replace(/\n/g, '<br>')}</p>`
});

console.log(`📧 Email sent to ${lead.email}: ${result.messageId}`);
return { success: true, messageId: result.messageId };

} catch (error) {
console.error(`❌ Email failed for ${lead.name}:`, error.message);
return { success: false, error: error.message };
}
}

async function sendMessenger(lead) {
try {
if (!lead.id) {
console.log(`⚠️ No lead ID for messenger, skipping`);
return { success: false, reason: 'No lead ID' };
}

const message = personalizeTemplate(templates.messenger, lead);

const response = await axios.post(
`https://graph.instagram.com/v18.0/me/messages`,
{
recipient: {
id: lead.id
},
message: {
text: message
}
},
{
params: {
access_token: process.env.META_PAGE_ACCESS_TOKEN
}
}
);

console.log(`💬 Messenger sent to lead ${lead.id}`);
return { success: true, messageId: response.data.message_id };

} catch (error) {
console.log(`⚠️ Messenger not available for this lead (expected for Lead Ads)`);
return { success: false, reason: 'Messenger not available' };
}
}

async function sendAutoResponses(lead) {
console.log(`\n🚀 Sending auto-responses for ${lead.name}...`);

const results = {
sms: await sendSMS(lead),
email: await sendEmail(lead),
messenger: await sendMessenger(lead),
timestamp: new Date().toISOString()
};

const successCount = Object.values(results).filter(r => r.success).length;
console.log(`✅ Auto-response summary: ${successCount}/3 channels sent`);
console.log(` - SMS: ${results.sms.success ? '✅' : '⚠️'}`);
console.log(` - Email: ${results.email.success ? '✅' : '⚠️'}`);
console.log(` - Messenger: ${results.messenger.success ? '✅' : '⚠️'}`);

return results;
}

module.exports = {
sendAutoResponses,
sendSMS,
sendEmail,
sendMessenger,
personalizeTemplate
};