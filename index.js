
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
	connectionString: process.env.DATABASE_URL,
	ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Simple intent recognizer + optional OpenAI integration for better replies
async function getOpenAIReply(message) {
	if (!process.env.OPENAI_API_KEY) return null;

	try {
		const resp = await fetch('https://api.openai.com/v1/chat/completions', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
			},
			body: JSON.stringify({
				model: 'gpt-3.5-turbo',
				messages: [
					{ role: 'system', content: 'You are Jarvis AI Manager: helpful, concise assistant for sales and ops.' },
					{ role: 'user', content: message },
				],
				max_tokens: 300,
			}),
			timeout: 15_000,
		});

		if (!resp.ok) {
			const text = await resp.text();
			console.error('OpenAI error', resp.status, text);
			return null;
		}

		const data = await resp.json();
		return data?.choices?.[0]?.message?.content?.trim() || null;
	} catch (err) {
		console.error('OpenAI request failed', err?.message || err);
		return null;
	}
}

function ruleBasedReply(message) {
	if (!message) return "I didn't get a message — please send something.";
	const m = message.toLowerCase();

	if (m.includes('weather')) {
		return "I can't fetch live weather from here. Tell me a city (e.g., 'weather in London') or set OPENAI_API_KEY to enable richer replies.";
	}

	if (m.includes('whatsapp')) {
		return 'Draft WhatsApp message:\nHi team — quick reminder to check the sales pipeline and update statuses. Thanks!';
	}

	if (m.includes('crm') || m.includes('contact') || m.includes('pipeline')) {
		return 'I can update CRM records. Tell me which contact or what change you want (e.g., "move 3 leads to Negotiation").';
	}

	if (m.includes('report') || m.includes('revenue') || m.includes('performance')) {
		return 'I can generate a report — specify time range and metric (e.g., "Q2 revenue by region").';
	}

	// fallback enriched echo
	return `Received: ${message}\n\nI can help automate tasks (WhatsApp, CRM, Slack, Email) and generate reports. For smarter replies, set the OPENAI_API_KEY environment variable.`;
}

app.post('/chat', async (req, res) => {
	const { message } = req.body || {};

	// Try OpenAI first if API key available
	if (process.env.OPENAI_API_KEY) {
		const ai = await getOpenAIReply(message || '');
		if (ai) return res.json({ response: ai });
		// if OpenAI fails, fall through to rule-based
	}

	const reply = ruleBasedReply(message);
	return res.json({ response: reply });
});

module.exports = app;
