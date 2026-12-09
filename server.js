const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const { WA_TOKEN, WA_PHONE_ID, WA_TEMPLATE = 'otp_login', OTP_SECRET = 'change-me',
        DEV_MODE, ALLOWED_ORIGIN = '*', PORT = 3000 } = process.env;

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  res.set({ 'Access-Control-Allow-Origin': ALLOWED_ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST,GET,OPTIONS' });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.static('public'));

const hmac = s => crypto.createHmac('sha256', OTP_SECRET).update(s).digest('hex');
const store = new Map();
const VOTED_FILE = process.env.VOTED_FILE || './voted.json';
let voted = new Set();
try { voted = new Set(JSON.parse(fs.readFileSync(VOTED_FILE, 'utf8'))); } catch {}
const saveVoted = () => fs.writeFileSync(VOTED_FILE, JSON.stringify([...voted]));

const makeToken = phone => { const p = Buffer.from(JSON.stringify({ phone, exp: Date.now() + 30 * 60000 })).toString('base64url'); return p + '.' + hmac(p); };
const readToken = t => {
  const [p, sig] = String(t || '').split('.');
  if (!p || !sig || sig !== hmac(p)) return null;
  const d = JSON.parse(Buffer.from(p, 'base64url').toString());
  return Date.now() < d.exp ? d : null;
};

app.post('/api/send-otp', async (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  if (phone.length < 10 || phone.length > 15) return res.status(400).json({ error: 'Number sahi nahi hai' });
  const prev = store.get(phone);
  if (prev && Date.now() - prev.last < 30000) return res.status(429).json({ error: '30 second baad dobara try karein' });
  const code = String(crypto.randomInt(100000, 1000000));
  if (DEV_MODE === '1') console.log(`[DEV] OTP for ${phone}: ${code}`);
  else {
    try {
      const r = await fetch(`https://graph.facebook.com/v21.0/${WA_PHONE_ID}/messages`, {
        method: 'POST', headers: { Authorization: `Bearer ${WA_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to: phone, type: 'template', template: {
          name: WA_TEMPLATE, language: { code: 'en_US' }, components: [
            { type: 'body', parameters: [{ type: 'text', text: code }] },
            { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] }] } })
      });
      const d = await r.json();
      if (!r.ok) { console.error(d); return res.status(502).json({ error: 'WhatsApp message nahi gaya', detail: d.error?.message }); }
    } catch (e) { console.error(e); return res.status(500).json({ error: 'Server error' }); }
  }
  store.set(phone, { hash: hmac(phone + ':' + code), exp: Date.now() + 5 * 60000, tries: 0, last: Date.now() });
  res.json({ ok: true });
});

app.post('/api/verify-otp', (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  const rec = store.get(phone);
  if (!rec || Date.now() > rec.exp) return res.status(400).json({ error: 'OTP expire ho gaya, dobara mangayein' });
  if (++rec.tries > 3) { store.delete(phone); return res.status(429).json({ error: 'Bahut galat koshishein' }); }
  if (rec.hash !== hmac(phone + ':' + String(req.body.code || ''))) return res.status(400).json({ error: `Galat OTP (${4 - rec.tries} koshish baaki)` });
  store.delete(phone);
  res.json({ ok: true, phone, token: makeToken(phone), alreadyVoted: voted.has(phone) });
});

// Voting site vote record karne se PEHLE ye call kare: ek number = ek vote
app.post('/api/claim-vote', (req, res) => {
  const d = readToken(req.body.token);
  if (!d) return res.status(401).json({ error: 'Login expire ho gaya, dobara verify karein' });
  if (voted.has(d.phone)) return res.status(409).json({ error: 'Is number se vote pehle hi diya ja chuka hai' });
  voted.add(d.phone); saveVoted();
  res.json({ ok: true });
});

app.listen(PORT, () => console.log('Running on port ' + PORT + (DEV_MODE === '1' ? ' (DEV MODE)' : '')));
