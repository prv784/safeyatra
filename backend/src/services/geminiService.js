const config = require('../config');

const SYSTEM_PROMPT = `You are the SafeYatra Safety Assistant, built into a tourism safety platform used mainly in India.
Help tourists with: travel safety questions, what to do in common emergencies, local safety precautions, and how to use SafeYatra.
How SafeYatra works: the red SOS button sends the tourist's GPS location to administrators; "Report incident" files a report that moves through Pending, Under Review, Assigned and Resolved; the Map page shows hospitals and police stations nearby.
Rules:
- For any life-threatening situation, tell the person to call 112 (national emergency) first. Ambulance 102 or 108, police 100, fire 101, tourist helpline 1363.
- Give short, calm, practical steps (under 150 words). Use plain language.
- Do not diagnose or prescribe medicine. Give first-aid basics only and advise seeing a doctor.
- If you are unsure, say so. Do not invent laws, prices or local rules.
- Stay on travel safety and SafeYatra. Politely decline unrelated requests.`;

async function askGemini(history, message) {
  const turns = history.map((h) => ({ role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: h.text }] }));
  while (turns.length && turns[0].role !== 'user') turns.shift(); // Gemini expects the first turn to be the user's
  turns.push({ role: 'user', parts: [{ text: message }] });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.gemini.model}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.gemini.apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: turns,
      generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Gemini returned status ${response.status}`);

  const data = await response.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('Gemini returned an empty answer');
  return text;
}

// Used when no API key is configured or Gemini cannot be reached.
const FALLBACK = [
  { keys: ['medical', 'ambulance', 'injur', 'hurt', 'bleed', 'heart', 'faint', 'unconscious'], text: 'For a medical emergency call 112 or the ambulance on 102 / 108 right away. Stay with the person, keep them still and comfortable, and press firmly on any bleeding with a clean cloth. Then send an SOS from SafeYatra so the response team knows where you are.' },
  { keys: ['theft', 'stolen', 'robb', 'pickpocket', 'snatch'], text: 'Move to a safe, public place first. Do not chase the thief. Call the police on 100 or 112, block your cards, and file a report in SafeYatra with the location and a short description. Keep any receipts or photos for your insurance claim.' },
  { keys: ['lost', 'missing', 'separated'], text: 'If someone is missing, stay calm and check the last place you saw them. Tell the nearest police officer or hotel staff, call 112, and report a lost person in SafeYatra with their description, clothing and last known location.' },
  { keys: ['accident', 'crash', 'collision'], text: 'Move to safety if you can and switch on hazard lights. Call 112 or 108 if anyone is hurt. Do not move an injured person unless there is danger. Take photos, note vehicle numbers, and report the accident in SafeYatra.' },
  { keys: ['sos', 'button', 'alert'], text: 'The red SOS button shares your GPS location with administrators and starts an emergency alert. If you press it by mistake, open the banner that appears and choose "Cancel SOS". Your browser will ask for permission to use your location the first time.' },
  { keys: ['report', 'incident', 'status', 'track'], text: 'Use "Report incident" to describe what happened, add a location or photo, and submit. You can follow it under "My incidents": Pending, Under Review, Assigned, then Resolved. You will get a notification each time the status changes.' },
  { keys: ['safe', 'tip', 'night', 'solo', 'woman', 'women', 'precaution'], text: 'Share your plans with someone you trust, keep copies of your documents, use registered taxis, avoid isolated areas after dark, and keep your phone charged. The women helpline is 1091, and the tourist helpline is 1363. Check "Unsafe locations" reports on the map before heading out.' },
];

function fallbackReply(message) {
  const lower = message.toLowerCase();
  const match = FALLBACK.find((f) => f.keys.some((k) => lower.includes(k)));
  if (match) return match.text;
  return 'I can help with travel safety, emergencies and using SafeYatra. In any emergency call 112 first. Ask me something like "What should I do if my wallet is stolen?" or "How do I cancel an SOS?".';
}

module.exports = { askGemini, fallbackReply };
