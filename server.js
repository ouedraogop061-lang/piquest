const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Remplace TON_USERNAME_PI par ton vrai pseudo Pi (sans @)
const ADMIN_USERNAME = process.env.ADMIN_PI_USERNAME || 'TON_USERNAME_PI';
const PI_API_KEY = process.env.PI_API_KEY || '';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Stockage en mémoire (à remplacer par une base persistante en production)
const users = new Map();
const activeSessions = new Map();
const tournaments = new Map();
const paymentLogs = [];

const QUESTIONS = [
  { id: 1, q: "Quelle est la capitale du Burkina Faso ?", options: ["Bobo-Dioulasso", "Ouagadougou", "Koudougou", "Banfora"], answer: 1 },
  { id: 2, q: "Combien de secondes dure le chronomètre standard par question dans PiQuest ?", options: ["10s", "15s", "30s", "45s"], answer: 1 },
  { id: 3, q: "Quel pourcentage de la cagnotte d'un tournoi revient au créateur ?", options: ["10 %", "25 %", "50 %", "75 %"], answer: 1 },
  { id: 4, q: "Quel pourcentage des achats de Pass Premium revient au créateur ?", options: ["50 %", "75 %", "90 %", "100 %"], answer: 3 }
];

function getOrCreateUser(username) {
  const clean = String(username || '').trim().toLowerCase();
  if (!clean) return null;
  if (!users.has(clean)) {
    users.set(clean, {
      username: clean,
      xp: 0,
      hasPremiumPass: false,
      banned: false,
      createdAt: Date.now()
    });
  }
  return users.get(clean);
}

// Authentification / profil joueur
app.post('/api/auth', (req, res) => {
  const { username } = req.body || {};
  const user = getOrCreateUser(username);
  if (!user) return res.status(400).json({ error: 'Pseudo Pi requis.' });
  if (user.banned) return res.status(403).json({ error: 'Compte suspendu.' });

  return res.json({
    user,
    isAdmin: user.username === ADMIN_USERNAME.toLowerCase()
  });
});

// Démarrer une manche chronométrée (anti-triche côté serveur)
app.post('/api/quiz/start', (req, res) => {
  const { username, questionId } = req.body || {};
  const user = getOrCreateUser(username);
  if (!user || user.banned) return res.status(403).json({ error: 'Accès refusé.' });

  const q = QUESTIONS.find((item) => item.id === Number(questionId)) || QUESTIONS[0];
  const sessionId = `${user.username}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  activeSessions.set(sessionId, {
    sessionId,
    username: user.username,
    questionId: q.id,
    startedAt: Date.now(),
    maxDurationMs: 16500 // 15s + petite tolérance réseau
  });

  return res.json({
    sessionId,
    question: { id: q.id, q: q.q, options: q.options },
    durationSeconds: 15
  });
});

// Valider la réponse côté serveur (vérifie le temps écoulé et la bonne réponse)
app.post('/api/quiz/answer', (req, res) => {
  const { sessionId, selectedIndex } = req.body || {};
  const session = activeSessions.get(sessionId);
  activeSessions.delete(sessionId);

  if (!session) {
    return res.status(400).json({ error: 'Session expirée ou invalide.' });
  }

  const elapsed = Date.now() - session.startedAt;
  if (elapsed > session.maxDurationMs) {
    return res.json({ correct: false, reason: 'Temps écoulé (anti-triche).', xpEarned: 0 });
  }

  const q = QUESTIONS.find((item) => item.id === session.questionId);
  const user = getOrCreateUser(session.username);
  const isCorrect = q && Number(selectedIndex) === q.answer;

  const multiplier = user.hasPremiumPass ? 2 : 1;
  const xpEarned = isCorrect ? 25 * multiplier : 0;
  user.xp += xpEarned;

  return res.json({
    correct: Boolean(isCorrect),
    xpEarned,
    totalXp: user.xp
  });
});

// Validation de paiement Pi (Pass Premium 100% créateur ou Tournoi 75% cagnotte / 25% créateur)
app.post('/api/pi/payment/complete', async (req, res) => {
  const { username, paymentId, txid, kind, amountPi, tournamentId } = req.body || {};
  const user = getOrCreateUser(username);
  const amount = Number(amountPi) || 0;

  if (!user || !paymentId || amount <= 0) {
    return res.status(400).json({ error: 'Paramètres de paiement invalides.' });
  }

  // Vérification optionnelle via l'API officielle Pi Platform si PI_API_KEY est définie
  if (PI_API_KEY) {
    try {
      const response = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Key ${PI_API_KEY}` }
      });
      if (!response.ok) {
        return res.status(400).json({ error: 'Paiement non vérifié par Pi API.' });
      }
    } catch (err) {
      return res.status(502).json({ error: 'Erreur de vérification auprès de Pi API.' });
    }
  }

  let split = { creatorPi: amount, prizePoolPi: 0 };

  if (kind === 'premium_pass') {
    user.hasPremiumPass = true;
    split = { creatorPi: amount, prizePoolPi: 0 };
  } else if (kind === 'tournament') {
    const tId = tournamentId || 'main_tournament';
    const current = tournaments.get(tId) || { id: tId, prizePoolPi: 0, creatorFeePi: 0, players: [] };
    const prizeShare = Number((amount * 0.75).toFixed(6));
    const creatorShare = Number((amount * 0.25).toFixed(6));
    current.prizePoolPi = Number((current.prizePoolPi + prizeShare).toFixed(6));
    current.creatorFeePi = Number((current.creatorFeePi + creatorShare).toFixed(6));
    current.players.push(user.username);
    tournaments.set(tId, current);
    split = { creatorPi: creatorShare, prizePoolPi: prizeShare };
  }

  const record = {
    paymentId,
    txid: txid || null,
    username: user.username,
    kind,
    amountPi: amount,
    split,
    timestamp: new Date().toISOString()
  };
  paymentLogs.push(record);

  return res.json({ ok: true, user, split, record });
});

// Panneau administrateur réservé au créateur
app.get('/api/admin/overview', (req, res) => {
  const requester = String(req.query.username || '').trim().toLowerCase();
  if (!requester || requester !== ADMIN_USERNAME.toLowerCase()) {
    return res.status(403).json({ error: 'Accès administrateur refusé.' });
  }

  return res.json({
    admin: requester,
    totalUsers: users.size,
    users: Array.from(users.values()),
    tournaments: Array.from(tournaments.values()),
    payments: paymentLogs
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`PiQuest server running on port ${PORT}`);
});
    
