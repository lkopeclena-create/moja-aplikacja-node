const express = require('express');
const { Pool } = require('pg');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS config (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS users (
      username     TEXT PRIMARY KEY,
      password     TEXT NOT NULL,
      display_name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS picks (
      username  TEXT NOT NULL,
      match_id  TEXT NOT NULL,
      h         INTEGER NOT NULL,
      a         INTEGER NOT NULL,
      locked_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (username, match_id)
    );
    CREATE TABLE IF NOT EXISTS results (
      match_id TEXT PRIMARY KEY,
      h        INTEGER NOT NULL,
      a        INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS knockout_queues (
      id         TEXT PRIMARY KEY,
      label      TEXT NOT NULL,
      sublabel   TEXT NOT NULL DEFAULT '',
      deadline   TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS knockout_matches (
      id         TEXT PRIMARY KEY,
      queue_id   TEXT NOT NULL REFERENCES knockout_queues(id) ON DELETE CASCADE,
      home       TEXT NOT NULL DEFAULT '?',
      away       TEXT NOT NULL DEFAULT '?',
      match_date DATE,
      match_time TEXT DEFAULT '',
      phase      TEXT NOT NULL,
      label      TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0
    );
  `);
  await pool.query(`
    INSERT INTO config(key,value) VALUES('adminPass','admin2026')
    ON CONFLICT(key) DO NOTHING
  `);
  console.log('✅ Baza danych gotowa');
}

async function getAdminPass() {
  const r = await pool.query(`SELECT value FROM config WHERE key='adminPass'`);
  return r.rows[0]?.value || 'admin2026';
}

// Deadliny kolejek grupowych (stałe)
const GROUP_DEADLINES = {
  m1:'2026-06-11T13:00:00Z',  m2:'2026-06-11T13:00:00Z',
  m3:'2026-06-11T13:00:00Z',  m4:'2026-06-11T13:00:00Z',
  m5:'2026-06-11T13:00:00Z',  m6:'2026-06-11T13:00:00Z',
  m7:'2026-06-11T13:00:00Z',  m8:'2026-06-11T13:00:00Z',
  m9:'2026-06-11T13:00:00Z',  m10:'2026-06-11T13:00:00Z',
  m11:'2026-06-11T13:00:00Z', m12:'2026-06-11T13:00:00Z',
  m13:'2026-06-11T13:00:00Z', m14:'2026-06-11T13:00:00Z',
  m15:'2026-06-11T13:00:00Z', m16:'2026-06-11T13:00:00Z',
  m17:'2026-06-11T13:00:00Z', m18:'2026-06-11T13:00:00Z',
  m19:'2026-06-11T13:00:00Z', m20:'2026-06-11T13:00:00Z',
  m21:'2026-06-11T13:00:00Z', m22:'2026-06-11T13:00:00Z',
  m23:'2026-06-11T13:00:00Z', m24:'2026-06-11T13:00:00Z',
  m25:'2026-06-18T10:00:00Z', m26:'2026-06-18T10:00:00Z',
  m27:'2026-06-18T10:00:00Z', m28:'2026-06-18T10:00:00Z',
  m29:'2026-06-18T10:00:00Z', m30:'2026-06-18T10:00:00Z',
  m31:'2026-06-18T10:00:00Z', m32:'2026-06-18T10:00:00Z',
  m33:'2026-06-18T10:00:00Z', m34:'2026-06-18T10:00:00Z',
  m35:'2026-06-18T10:00:00Z', m36:'2026-06-18T10:00:00Z',
  m37:'2026-06-18T10:00:00Z', m38:'2026-06-18T10:00:00Z',
  m39:'2026-06-18T10:00:00Z', m40:'2026-06-18T10:00:00Z',
  m41:'2026-06-18T10:00:00Z', m42:'2026-06-18T10:00:00Z',
  m43:'2026-06-18T10:00:00Z', m44:'2026-06-18T10:00:00Z',
  m45:'2026-06-18T10:00:00Z', m46:'2026-06-18T10:00:00Z',
  m47:'2026-06-18T10:00:00Z', m48:'2026-06-18T10:00:00Z',
  m49:'2026-06-23T16:00:00Z', m50:'2026-06-23T16:00:00Z',
  m51:'2026-06-23T16:00:00Z', m52:'2026-06-23T16:00:00Z',
  m53:'2026-06-23T16:00:00Z', m54:'2026-06-23T16:00:00Z',
  m55:'2026-06-23T16:00:00Z', m56:'2026-06-23T16:00:00Z',
  m57:'2026-06-23T16:00:00Z', m58:'2026-06-23T16:00:00Z',
  m59:'2026-06-23T16:00:00Z', m60:'2026-06-23T16:00:00Z',
  m61:'2026-06-23T16:00:00Z', m62:'2026-06-23T16:00:00Z',
  m63:'2026-06-23T16:00:00Z', m64:'2026-06-23T16:00:00Z',
  m65:'2026-06-23T16:00:00Z', m66:'2026-06-23T16:00:00Z',
  m67:'2026-06-23T16:00:00Z', m68:'2026-06-23T16:00:00Z',
  m69:'2026-06-23T16:00:00Z', m70:'2026-06-23T16:00:00Z',
  m71:'2026-06-23T16:00:00Z', m72:'2026-06-23T16:00:00Z',
};

// ── GET /api/state ──────────────────────────────
app.get('/api/state', async (req, res) => {
  try {
    const [uR, pR, rR, kqR, kmR] = await Promise.all([
      pool.query(`SELECT username, display_name FROM users`),
      pool.query(`SELECT username, match_id, h, a FROM picks`),
      pool.query(`SELECT match_id, h, a FROM results`),
      pool.query(`SELECT * FROM knockout_queues ORDER BY deadline`),
      pool.query(`SELECT * FROM knockout_matches ORDER BY queue_id, sort_order`),
    ]);
    const users = {};
    uR.rows.forEach(r => { users[r.username] = { displayName: r.display_name }; });
    const picks = {};
    pR.rows.forEach(r => {
      if (!picks[r.username]) picks[r.username] = {};
      picks[r.username][r.match_id] = { h: r.h, a: r.a };
    });
    const results = {};
    rR.rows.forEach(r => { results[r.match_id] = { h: r.h, a: r.a }; });
    const knockoutQueues = kqR.rows.map(q => ({
      id: q.id, label: q.label, sublabel: q.sublabel, deadline: q.deadline,
      matches: kmR.rows.filter(m => m.queue_id === q.id).map(m => ({
        id: m.id, home: m.home, away: m.away,
        date: m.match_date ? m.match_date.toISOString().slice(0,10) : '',
        time: m.match_time, phase: m.phase, label: m.label
      }))
    }));
    res.json({ users, picks, results, knockoutQueues });
  } catch(e) { res.status(500).json({ ok:false, error:e.message }); }
});

// ── AUTH ────────────────────────────────────────
app.post('/api/register', async (req, res) => {
  const { username, password, displayName } = req.body;
  if (!username||!password||!displayName) return res.json({ok:false,error:'Wypełnij wszystkie pola'});
  if (username.length < 3) return res.json({ok:false,error:'Login min. 3 znaki'});
  if (password.length < 4) return res.json({ok:false,error:'Hasło min. 4 znaki'});
  if (username === 'admin') return res.json({ok:false,error:'Login "admin" jest zarezerwowany'});
  try {
    await pool.query(`INSERT INTO users(username,password,display_name) VALUES($1,$2,$3)`, [username,password,displayName]);
    res.json({ ok:true, displayName });
  } catch(e) {
    res.json({ ok:false, error: e.code==='23505' ? 'Ten login jest już zajęty' : e.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username||!password) return res.json({ok:false,error:'Podaj login i hasło'});
  const r = await pool.query(`SELECT * FROM users WHERE username=$1`, [username]);
  if (!r.rows.length) return res.json({ok:false,error:'Nieznany login'});
  if (r.rows[0].password !== password) return res.json({ok:false,error:'Złe hasło'});
  res.json({ ok:true, displayName: r.rows[0].display_name });
});

app.post('/api/admin/login', async (req, res) => {
  const ap = await getAdminPass();
  res.json(req.body.password === ap ? {ok:true} : {ok:false,error:'Złe hasło admina'});
});

// ── PICKS ───────────────────────────────────────
app.post('/api/pick', async (req, res) => {
  const { username, password, matchId, h, a } = req.body;
  try {
    const uR = await pool.query(`SELECT * FROM users WHERE username=$1`, [username]);
    if (!uR.rows.length || uR.rows[0].password !== password)
      return res.json({ok:false,error:'Brak autoryzacji'});

    // Sprawdź deadline
    let deadline = null;
    if (GROUP_DEADLINES[matchId]) {
      deadline = new Date(GROUP_DEADLINES[matchId]);
    } else {
      const kmR = await pool.query(
        `SELECT kq.deadline FROM knockout_matches km
         JOIN knockout_queues kq ON km.queue_id = kq.id
         WHERE km.id = $1`, [matchId]
      );
      if (kmR.rows.length) deadline = new Date(kmR.rows[0].deadline);
    }
    if (deadline && new Date() > deadline)
      return res.json({ok:false,error:'🔒 Obstawianie tej kolejki jest zamknięte!'});

    await pool.query(
      `INSERT INTO picks(username,match_id,h,a) VALUES($1,$2,$3,$4)`,
      [username, matchId, h, a]
    );
    res.json({ ok:true });
  } catch(e) {
    res.json({ ok:false, error: e.code==='23505' ? 'Typ już zapisany – nie można zmienić!' : e.message });
  }
});

// ── RESULTS (admin) ─────────────────────────────
app.post('/api/result', async (req, res) => {
  const { adminPass, matchId, h, a } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Brak uprawnień'});
  await pool.query(
    `INSERT INTO results(match_id,h,a) VALUES($1,$2,$3)
     ON CONFLICT(match_id) DO UPDATE SET h=$2, a=$3`,
    [matchId, h, a]
  );
  res.json({ ok:true });
});

app.delete('/api/result', async (req, res) => {
  const { adminPass, matchId } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Brak uprawnień'});
  await pool.query(`DELETE FROM results WHERE match_id=$1`, [matchId]);
  res.json({ ok:true });
});

// ── KNOCKOUT QUEUES (admin) ─────────────────────
app.post('/api/admin/knockout-queue', async (req, res) => {
  const { adminPass, id, label, sublabel, deadline } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Brak uprawnień'});
  if (!id||!label||!deadline) return res.json({ok:false,error:'Brak wymaganych pól'});
  try {
    await pool.query(
      `INSERT INTO knockout_queues(id,label,sublabel,deadline) VALUES($1,$2,$3,$4)
       ON CONFLICT(id) DO UPDATE SET label=$2,sublabel=$3,deadline=$4`,
      [id, label, sublabel||'', new Date(deadline)]
    );
    res.json({ ok:true });
  } catch(e) { res.json({ok:false,error:e.message}); }
});

app.delete('/api/admin/knockout-queue', async (req, res) => {
  const { adminPass, id } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Brak uprawnień'});
  await pool.query(`DELETE FROM knockout_queues WHERE id=$1`, [id]);
  res.json({ ok:true });
});

// ── KNOCKOUT MATCHES (admin) ────────────────────
app.post('/api/admin/knockout-match', async (req, res) => {
  const { adminPass, id, queueId, home, away, date, time, phase, label, sortOrder } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Brak uprawnień'});
  if (!id||!queueId||!phase) return res.json({ok:false,error:'Brak wymaganych pól'});
  try {
    await pool.query(
      `INSERT INTO knockout_matches(id,queue_id,home,away,match_date,match_time,phase,label,sort_order)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT(id) DO UPDATE SET home=$3,away=$4,match_date=$5,match_time=$6,phase=$7,label=$8,sort_order=$9`,
      [id, queueId, home||'?', away||'?', date||null, time||'', phase, label||'', sortOrder||0]
    );
    res.json({ ok:true });
  } catch(e) { res.json({ok:false,error:e.message}); }
});

app.delete('/api/admin/knockout-match', async (req, res) => {
  const { adminPass, id } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Brak uprawnień'});
  await pool.query(`DELETE FROM knockout_matches WHERE id=$1`, [id]);
  res.json({ ok:true });
});

// ── ADMIN: gracze / hasło / reset ───────────────
app.delete('/api/admin/user', async (req, res) => {
  const { adminPass, username } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Brak uprawnień'});
  await pool.query(`DELETE FROM picks WHERE username=$1`, [username]);
  await pool.query(`DELETE FROM users WHERE username=$1`, [username]);
  res.json({ ok:true });
});

app.put('/api/admin/password', async (req, res) => {
  const { adminPass, newPass } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Złe hasło'});
  if (!newPass||newPass.length<4) return res.json({ok:false,error:'Hasło min. 4 znaki'});
  await pool.query(`UPDATE config SET value=$1 WHERE key='adminPass'`, [newPass]);
  res.json({ ok:true });
});

app.post('/api/admin/reset', async (req, res) => {
  const { adminPass } = req.body;
  if (adminPass !== await getAdminPass()) return res.json({ok:false,error:'Brak uprawnień'});
  await pool.query(`DELETE FROM picks`);
  await pool.query(`DELETE FROM results`);
  res.json({ ok:true });
});

// ── START ────────────────────────────────────────
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n⚽ Typer MŚ 2026 → http://localhost:${PORT}`);
    console.log(`🔐 Hasło admina: admin2026\n`);
  });
}).catch(e => { console.error('DB error:', e.message); process.exit(1); });
