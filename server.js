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
];const QUESTIONS = [
  { id: 1, q: "Quel navigateur permet d'accéder aux applications décentralisées de l'écosystème Pi Network ?", options: ["Pi Browser", "Pi Wallet Only", "Pi Node Studio", "Pi Explorer Pro"], answer: 0 },
  { id: 2, q: "Quel outil de l'écosystème Pi Network sert à consulter les transactions et blocs enregistrés sur la blockchain ?", options: ["Pi Chat", "Pi Blockchain Explorer", "Pi Fireside", "Pi Brainstorm"], answer: 1 },
  { id: 3, q: "Quel espace communautaire de Pi Network permet aux pionniers de publier des posts et d'interagir avec des jetons ?", options: ["Pi KYC Hub", "Fireside Forum", "Pi Mining Pool", "Pi Node Cloud"], answer: 1 },
  { id: 4, q: "À quoi sert la procédure KYC dans l'écosystème Pi Network ?", options: ["À créer un mot de passe Wi-Fi", "À vérifier l'identité réelle des pionniers", "À supprimer les applications tierces", "À augmenter la taille de l'écran"], answer: 1 },
  { id: 5, q: "Quel logiciel permet aux pionniers de faire tourner un nœud sur ordinateur pour participer au réseau ?", options: ["Pi Node", "Pi Camera", "Pi Scanner", "Pi Music"], answer: 0 },
  { id: 6, q: "Quel espace de Pi Network encourage la proposition d'idées de projets et d'applications communautaires ?", options: ["Pi Brainstorm", "Pi Maps", "Pi Weather", "Pi Drive"], answer: 0 },
  { id: 7, q: "Dans l'écosystème Pi Network, quel portefeuille permet de gérer ses soldes et transferts en Pi ?", options: ["Pi Wallet", "Pi Gallery", "Pi Contacts", "Pi Clock"], answer: 0 },
  { id: 8, q: "Quelle plateforme permet aux développeurs d'enregistrer et configurer une application liée à Pi Network ?", options: ["Pi Developer Portal", "Pi Photo Editor", "Pi Sound Mixer", "Pi Book Store"], answer: 0 },
  { id: 9, q: "Quel est l'un des objectifs majeurs d'une économie d'applications (dApps) dans un écosystème Web3 comme Pi ?", options: ["Favoriser l'échange de biens et services", "Remplacer tous les câbles électriques", "Supprimer l'accès à Internet", "Réduire la rotation de la Terre"], answer: 0 },
  { id: 10, q: "Quelle bonne pratique de sécurité protège l'accès à un portefeuille blockchain comme Pi Wallet ?", options: ["Partager sa phrase secrète en public", "Garder sa phrase secrète hors ligne et confidentielle", "Publier sa clé privée sur un forum", "Noter son code sur un site inconnu"], answer: 1 },
  { id: 11, q: "Quel est le principal rôle des forêts tropicales dans l'écosystème mondial ?", options: ["Stocker du carbone et abriter une grande biodiversité", "Produire du pétrole brut", "Empêcher toute pluie de tomber", "Refroidir uniquement les pôles"], answer: 0 },
  { id: 12, q: "Quelle couche de l'atmosphère terrestre protège la vie en filtrant une grande partie des rayons ultraviolets ?", options: ["La couche d'ozone", "La croûte terrestre", "Le manteau inférieur", "Le noyau externe"], answer: 0 },
  { id: 13, q: "Quel processus permet aux plantes vertes de transformer la lumière solaire en énergie chimique ?", options: ["La photosynthèse", "La fermentation", "L'érosion", "La cristallisation"], answer: 0 },
  { id: 14, q: "Quel phénomène naturel assure la circulation continue de l'eau entre océans, atmosphère et continents ?", options: ["Le cycle de l'eau", "La tectonique des plaques", "La marée noire", "L'effet de serre industriel"], answer: 0 },
  { id: 15, q: "Quelle part approximative de la surface de la Terre est recouverte d'eau (océans et mers) ?", options: ["Environ 20 %", "Environ 50 %", "Environ 71 %", "Environ 95 %"], answer: 2 },
  { id: 16, q: "Quel écosystème marin abrite une très grande variété d'espèces aquatiques tout en protégeant certains littoraux ?", options: ["Les récifs coralliens", "Les dunes de sable sec", "Les glaciers polaires", "Les grottes volcaniques"], answer: 0 },
  { id: 17, q: "Qu'appelle-t-on la biodiversité à l'échelle d'une région ou de la planète ?", options: ["La diversité des formes de vie et des écosystèmes", "La quantité de béton dans une ville", "La vitesse du vent en altitude", "La température moyenne du sol"], answer: 0 },
  { id: 18, q: "Quel est le rôle écologique des pollinisateurs comme les abeilles et certains oiseaux ?", options: ["Favoriser la reproduction de nombreuses plantes à fleurs", "Transformer l'eau salée en eau douce", "Déplacer les continents", "Créer des éclipses lunaires"], answer: 0 },
  { id: 19, q: "Quelle source d'énergie est considérée comme renouvelable à l'échelle humaine ?", options: ["L'énergie solaire", "Le charbon", "Le pétrole", "Le gaz naturel"], answer: 0 },
  { id: 20, q: "Quel gaz à effet de serre augmente fortement à cause de la combustion des énergies fossiles ?", options: ["Le dioxyde de carbone (CO2)", "L'argon", "Le néon", "Le xénon"], answer: 0 },
  { id: 21, q: "Quel biome terrestre se caractérise par de faibles précipitations et une végétation adaptée au manque d'eau ?", options: ["Le désert", "La forêt équatoriale", "La mangrove", "La toundra humide"], answer: 0 },
  { id: 22, q: "Quel écosystème côtier pousse dans les zones tropicales et protège les côtes contre l'érosion ?", options: ["La mangrove", "La steppe alpine", "La taïga boréale", "La savane glaciaire"], answer: 0 },
  { id: 23, q: "Dans une chaîne alimentaire, quel est le rôle des organismes décomposeurs (champignons, bactéries, vers) ?", options: ["Recycler la matière organique en éléments nutritifs", "Produire de la lumière solaire", "Faire tourner la Terre", "Créer des séismes"], answer: 0 },
  { id: 24, q: "Quel est l'impact principal de la déforestation à grande échelle sur l'écosystème mondial ?", options: ["La perte d'habitats et la baisse du stockage de carbone", "L'augmentation instantanée des glaciers", "La disparition de la gravité", "La création de nouveaux océans"], answer: 0 },
  { id: 25, q: "Quelle pratique aide à préserver la fertilité des sols agricoles tout en limitant l'érosion ?", options: ["La rotation des cultures et le couvert végétal", "Le brûlage systématique des sols", "L'imperméabilisation totale", "L'extraction illimitée de sable"], answer: 0 },
  { id: 26, q: "Quel océan sépare l'Afrique et l'Europe de l'Amérique ?", options: ["L'océan Atlantique", "L'océan Indien", "L'océan Arctique", "L'océan Austral"], answer: 0 },
  { id: 27, q: "Quel phénomène géologique se produit lorsque des plaques tectoniques glissent, entrent en collision ou s'écartent ?", options: ["Séismes, volcans et formation de reliefs", "Marées lunaires quotidiennes", "Saisons astronomiques", "Aurores boréales uniquement"], answer: 0 },
  { id: 28, q: "Quelle est l'unité de base du vivant présente chez tous les organismes vivants connus ?", options: ["La cellule", "L'atome de fer seul", "Le cristal de quartz", "La goutte d'eau"], answer: 0 },
  { id: 29, q: "Quel type d'eau représente la majorité de l'eau douce liquide facilement accessible à la surface des continents ?", options: ["L'eau des lacs, rivières et nappes phréatiques", "L'eau salée des mers ouvertes", "La vapeur d'eau des volcans", "La glace des comètes"], answer: 0 },
  { id: 30, q: "Pourquoi les zones humides (marais, deltas, tourbières) sont-elles précieuses pour la planète ?", options: ["Elles filtrent l'eau, abritent la faune et régulent les crues", "Elles produisent de l'électricité nucléaire", "Elles empêchent la Terre de tourner", "Elles remplacent l'atmosphère"], answer: 0 },
  { id: 31, q: "Quel gaz compose environ 78 % de l'air sec que nous respirons sur Terre ?", options: ["L'azote", "L'hélium", "Le méthane", "L'ozone"], answer: 0 },
  { id: 32, q: "Quel mouvement de la Terre est principalement à l'origine de l'alternance entre le jour et la nuit ?", options: ["Sa rotation sur elle-même en 24 heures environ", "Sa révolution autour du Soleil en un an", "L'éclipse de la Lune", "Le mouvement des marées"], answer: 0 },
  { id: 33, q: "Qu'est-ce qui explique principalement l'existence des saisons sur Terre ?", options: ["L'inclinaison de l'axe de rotation de la Terre et sa révolution autour du Soleil", "La distance fixe avec Mars", "La couleur des océans", "La vitesse du vent à l'équateur"], answer: 0 },
  { id: 34, q: "Quelle action du quotidien contribue le plus directement à réduire les déchets plastiques dans l'environnement ?", options: ["Réutiliser des contenants durables et réduire l'usage unique", "Jeter les plastiques dans les cours d'eau", "Brûler tous les emballages à l'air libre", "Multiplier les sacs jetables"], answer: 0 },
  { id: 35, q: "Quel est l'intérêt de l'énergie hydroélectrique dans un mix énergétique ?", options: ["Produire de l'électricité à partir du mouvement de l'eau", "Extraire du charbon souterrain", "Rafraîchir l'espace interplanétaire", "Créer des cyclones"], answer: 0 },
  { id: 36, q: "Quel est l'intérêt de l'énergie éolienne ?", options: ["Transformer l'énergie du vent en électricité sans combustion", "Remplacer l'eau potable", "Arrêter la rotation de la Terre", "Produire du plastique"], answer: 0 },
  { id: 37, q: "Dans l'écosystème Pi Network, quel rôle joue une application de quiz comme PiQuest ?", options: ["Engager la communauté autour d'activités ludiques et éducatives", "Modifier les lois de la physique", "Remplacer la connexion réseau du téléphone", "Effacer la mémoire du navigateur"], answer: 0 },
  { id: 38, q: "Pourquoi le commerce entre pairs (peer-to-peer) est-il souvent mis en avant dans les projets communautaires Pi ?", options: ["Pour permettre des échanges directs entre membres de l'écosystème", "Pour empêcher les échanges locaux", "Pour bloquer l'accès aux créateurs", "Pour supprimer les profils utilisateurs"], answer: 0 },
  { id: 39, q: "Quel est l'un des avantages de l'économie circulaire par rapport au modèle linéaire 'extraire, produire, jeter' ?", options: ["Réparer, réemployer et recycler pour limiter le gaspillage", "Augmenter le volume de déchets enfouis", "Épuiser plus vite les ressources", "Interdire la réparation des objets"], answer: 0 },
  { id: 40, q: "Quel milieu naturel abrite les barrières de corail tropicales ?", options: ["Des eaux marines chaudes, peu profondes et éclairées", "Des déserts de sable sans eau", "Des sommets enneigés secs", "Des grottes sans lumière ni eau"], answer: 0 },
  { id: 41, q: "Quel rôle jouent les océans dans le climat mondial ?", options: ["Ils absorbent une grande part de la chaleur et du CO2 et transportent la chaleur", "Ils n'ont aucun effet sur la météo", "Ils produisent toute l'énergie solaire", "Ils arrêtent les vents"], answer: 0 },
  { id: 42, q: "Qu'est-ce qu'une espèce endémique ?", options: ["Une espèce naturellement présente uniquement dans une zone géographique précise", "Une espèce qui vit sur toutes les planètes", "Une espèce fabriquée en laboratoire", "Une espèce sans cellule"], answer: 0 },
  { id: 43, q: "Pourquoi la protection des bassins versants et des sources est-elle essentielle pour la vie ?", options: ["Elle garantit l'alimentation en eau des populations, de l'agriculture et de la faune", "Elle augmente la salinité des rivières", "Elle assèche les sols fertiles", "Elle bloque la pluie"], answer: 0 },
  { id: 44, q: "Quel est l'effet principal de l'urbanisation non maîtrisée sur les écosystèmes locaux ?", options: ["La fragmentation des milieux naturels et l'imperméabilisation des sols", "La création automatique de forêts primaires", "La disparition des besoins en eau", "La baisse de la population humaine"], answer: 0 },
  { id: 45, q: "Quel est le rôle des arbres en milieu urbain ?", options: ["Offrir de l'ombre, rafraîchir l'air et soutenir la biodiversité locale", "Augmenter la température du bitume", "Bloquer toute circulation d'air", "Remplacer les rivières"], answer: 0 },
  { id: 46, q: "Dans la nature, qu'est-ce qu'une symbiose ?", options: ["Une association étroite et durable entre deux organismes vivants", "Un type de roche volcanique", "Un mouvement des marées", "Un nuage de poussière"], answer: 0 },
  { id: 47, q: "Quel est l'un des défis majeurs de la transition écologique à l'échelle mondiale ?", options: ["Concilier besoins humains, développement économique et préservation des ressources", "Supprimer toute agriculture", "Arrêter l'accès à l'éducation", "Isoler chaque pays sans échange"], answer: 0 },
  { id: 48, q: "Quel est l'intérêt d'utiliser un système de chronomètre et de validation serveur dans un jeu comme PiQuest ?", options: ["Garantir des parties équitables et limiter la triche", "Ralentir volontairement l'affichage", "Effacer le score des joueurs", "Empêcher de répondre"], answer: 0 },
  { id: 49, q: "Quel écosystème joue un rôle clé comme puits de carbone tout en abritant une faune et une flore variées ?", options: ["Les forêts et les zones humides", "Les parkings goudronnés", "Les décharges à ciel ouvert", "Les zones industrielles vides"], answer: 0 },
  { id: 50, q: "Pourquoi l'éducation et le partage de connaissances sont-ils essentiels dans l'écosystème mondial ?", options: ["Ils aident les communautés à innover, coopérer et préserver leur environnement", "Ils limitent la résolution de problèmes", "Ils isolent les idées nouvelles", "Ils empêchent l'apprentissage"], answer: 0 }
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
    
