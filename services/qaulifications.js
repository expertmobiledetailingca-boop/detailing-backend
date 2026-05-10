const qualificationRules = require('../config/rules.json');

function qualifyLead(lead) {
let score = 0;
let reason = [];
let priority = 'Low';

const serviceScores = {
'ceramic coating': 100,
'ceramic coat': 100,
'paint correction': 100,
'paint correcting': 100,
'full detail': 75,
'full detailing': 75,
'exterior detail': 50,
'interior detail': 50,
'wash': 25
};

const service = (lead.serviceType || '').toLowerCase();
let serviceScore = 0;

if (serviceScores[service]) {
serviceScore = serviceScores[service];
} else {
for (const [key, value] of Object.entries(serviceScores)) {
if (service.includes(key) || key.includes(service)) {
serviceScore = value;
break;
}
}
}

score += serviceScore;
if (serviceScore > 0) {
reason.push(`Service: ${lead.serviceType} (${serviceScore} pts)`);
}

const budget = lead.budget || 0;
const minBudget = qualificationRules.budget.min || 150;

if (budget >= minBudget) {
score += 50;
reason.push(`Budget: $${budget} (meets $${minBudget}+ threshold, 50 pts)`);
} else if (budget > 0) {
score += 25;
reason.push(`Budget: $${budget} (below threshold, 25 pts)`);
}

const timeline = (lead.timeline || '').toLowerCase();
let timelineScore = 0;

if (timeline.includes('asap') || timeline.includes('urgent') || timeline.includes('today') || timeline.includes('tomorrow')) {
timelineScore = 40;
reason.push(`Timeline: ASAP (40 pts)`);
} else if (timeline.includes('week')) {
timelineScore = 30;
reason.push(`Timeline: This Week (30 pts)`);
} else if (timeline.includes('month')) {
timelineScore = 20;
reason.push(`Timeline: This Month (20 pts)`);
}

score += timelineScore;

let contactScore = 0;
if (lead.phone) contactScore += 10;
if (lead.email) contactScore += 10;
if (lead.name && lead.name !== 'Unknown') contactScore += 10;

score += contactScore;
reason.push(`Contact Info: ${contactScore} pts`);

if (lead.location) {
score += 5;
reason.push(`Location provided: 5 pts`);
}

const qualifiedThreshold = qualificationRules.qualifiedThreshold || 70;
let status;

if (score >= qualifiedThreshold) {
status = 'QUALIFIED';
} else {
status = 'NEEDS_REVIEW';
}

if (score >= 200) {
priority = 'CRITICAL';
} else if (score >= 150) {
priority = 'HIGH';
} else if (score >= 100) {
priority = 'MEDIUM';
} else {
priority = 'LOW';
}

return {
score: Math.min(score, 100),
rawScore: score,
status,
reason: reason.join(' | '),
priority,
breakdown: {
service: serviceScore,
budget: budget >= minBudget ? 50 : 25,
timeline: timelineScore,
contact: contactScore,
location: lead.location ? 5 : 0
}
};
}

module.exports = { qualifyLead };