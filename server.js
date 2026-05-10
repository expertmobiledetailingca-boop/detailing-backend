// ===== SERVER.JS =====
// Main Express server for Meta Leads Management System

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const admin = require('firebase-admin');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const serviceAccount = JSON.parse(process.env.FIREBASE_CREDENTIALS);

admin.initializeApp({
credential: admin.credential.cert(serviceAccount),
databaseURL: process.env.FIREBASE_DB_URL
});

const db = admin.database();

const { qualifyLead } = require('./services/qualification');
const { sendAutoResponses } = require('./services/responses');
const { notifyYou } = require('./services/notifications');

app.get('/health', (req, res) => {
res.json({ status: 'Backend is running! ✅' });
});

app.get('/webhook/meta', (req, res) => {
const verify_token = process.env.META_WEBHOOK_VERIFY_TOKEN;
const mode = req.query['hub.mode'];
const token = req.query['hub.verify_token'];
const challenge = req.query['hub.challenge'];

if (mode === 'subscribe' && token === verify_token) {
console.log('✅ Webhook verified with Meta');
res.status(200).send(challenge);
} else {
console.log('❌ Webhook verification failed');
res.status(403).send('Forbidden');
}
});

app.get('/api/leads', async (req, res) => {
try {
const snapshot = await db.ref('leads').once('value');
const leads = snapshot.val() || {};
res.json(leads);
} catch (error) {
res.status(500).json({ error: error.message });
}
});

app.get('/api/leads/:id', async (req, res) => {
try {
const snapshot = await db.ref(`leads/${req.params.id}`).once('value');
const lead = snapshot.val();
if (!lead) {
return res.status(404).json({ error: 'Lead not found' });
}
res.json(lead);
} catch (error) {
res.status(500).json({ error: error.message });
}
});

app.put('/api/leads/:id', async (req, res) => {
try {
const { status, notes, contacted } = req.body;
const updates = {};

if (status) updates.status = status;
if (contacted !== undefined) updates.contacted = contacted;
if (notes) {
const snapshot = await db.ref(`leads/${req.params.id}/notes`).once('value');
const existingNotes = snapshot.val() || [];
existingNotes.push({
text: notes,
timestamp: new Date().toISOString()
});
updates.notes = existingNotes;
}

await db.ref(`leads/${req.params.id}`).update(updates);
res.json({ success: true, message: 'Lead updated' });
} catch (error) {
res.status(500).json({ error: error.message });
}
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
console.log(`
╔════════════════════════════════════════╗
║ Meta Leads Management Backend ║
║ Server running on port ${PORT} ║
║ Status: ✅ Ready to receive leads ║
╚════════════════════════════════════════╝
`);
console.log(`Webhook URL: http://localhost:${PORT}/webhook/meta`);
});

module.exports = app;
