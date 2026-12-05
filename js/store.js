/* Capa de datos y autenticación.
   VERSIÓN INICIAL: todo se guarda en localStorage del navegador (sin servidor).
   Todas las funciones públicas son async para poder sustituir esta implementación
   por llamadas a una API REST real sin cambiar las vistas. */
window.FP = window.FP || {};
(() => {
  const u = FP.u, cfg = FP.config;
  const fresh = () => ({ version: 1, users: {}, data: {}, session: null, contacts: [] });
  let db = fresh();
  let persistent = true;

  function load() {
    try {
      const raw = localStorage.getItem(cfg.storageKey);
      db = raw ? Object.assign(fresh(), JSON.parse(raw)) : fresh();
    } catch (e) { db = fresh(); persistent = false; }
  }
  function save() {
    try { localStorage.setItem(cfg.storageKey, JSON.stringify(db)); }
    catch (e) { persistent = false; }
  }

  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  function randomHex(n) {
    const a = new Uint8Array(n);
    (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256 | 0);
    return hex(a);
  }
  /* PBKDF2-SHA256. Evita guardar contraseñas en claro; NO sustituye la autenticación de un servidor. */
  async function hashPassword(pw, salt) {
    if (window.crypto && crypto.subtle) {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
      return hex(bits);
    }
    let h = 2166136261;
    for (const c of salt + pw) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return 'fnv' + h.toString(16);
  }

  const emptyData = () => ({ plans: [], logs: [], goals: [], teams: [] });

  const store = FP.store = {
    init: load,
    isPersistent: () => persistent,

    user() { return db.session ? db.users[db.session] || null : null; },
    data() { const us = store.user(); return us ? (db.data[us.id] ||= emptyData()) : null; },

    /* Modifica los datos del usuario actual y guarda */
    update(fn) { const d = store.data(); if (!d) return; fn(d); save(); },
    updateUser(patch) { const us = store.user(); if (!us) return; Object.assign(us, patch); save(); },

    async register(f) {
      const email = f.email.trim().toLowerCase();
      if (Object.values(db.users).some(x => x.email === email)) throw new Error('Ya existe una cuenta con ese correo en este navegador.');
      const salt = randomHex(16);
      const id = 'u_' + u.uid();
      db.users[id] = {
        id, email, salt, hash: await hashPassword(f.password, salt),
        name: f.name.trim(), role: f.role, position: f.position, age: f.age ? Number(f.age) : null, level: f.level,
        plan: 'free', premiumUntil: null, createdAt: new Date().toISOString(), demo: false
      };
      db.data[id] = emptyData();
      db.session = id;
      save();
      return db.users[id];
    },

    async login(email, password) {
      const us = Object.values(db.users).find(x => x.email === email.trim().toLowerCase() && !x.demo);
      if (!us || (await hashPassword(password, us.salt)) !== us.hash) throw new Error('Correo o contraseña incorrectos.');
      db.session = us.id; save();
      return us;
    },

    logout() { db.session = null; save(); },

    async changePassword(current, next) {
      const us = store.user();
      if ((await hashPassword(current, us.salt)) !== us.hash) throw new Error('La contraseña actual no es correcta.');
      us.salt = randomHex(16); us.hash = await hashPassword(next, us.salt); save();
    },

    deleteAccount() {
      const us = store.user(); if (!us) return;
      delete db.users[us.id]; delete db.data[us.id]; db.session = null; save();
    },

    exportJSON() {
      const us = store.user();
      const { salt, hash, ...profile } = us;
      return JSON.stringify({ perfil: profile, datos: store.data() }, null, 2);
    },

    /* Cuentas de demostración con datos de ejemplo claramente marcados */
    loginDemo(role = 'jugador', reset = false) {
      const id = role === 'entrenador' ? 'demo_coach' : 'demo_player';
      if (!db.users[id] || reset) {
        db.users[id] = {
          id, email: id + '@demo.local', salt: '', hash: '', demo: true,
          name: role === 'entrenador' ? 'Entrenador Demo' : 'Jugador Demo',
          role, position: role === 'entrenador' ? 'Sin posición fija' : 'Mediocentro', age: role === 'entrenador' ? 38 : 19,
          level: 'Semiprofesional', plan: 'free', premiumUntil: null, createdAt: new Date().toISOString()
        };
        db.data[id] = FP.demo.build(role);
      }
      db.session = id; save();
      return db.users[id];
    },

    isPremium(us = store.user()) {
      return !!us && us.plan === 'premium' && (!us.premiumUntil || us.premiumUntil >= u.today());
    },
    limits(us = store.user()) { return cfg.limits[store.isPremium(us) ? 'premium' : 'free']; },
    activateTrial() { store.updateUser({ plan: 'premium', premiumUntil: u.addDays(u.today(), cfg.trialDays), trial: true }); },
    endPremium() { store.updateUser({ plan: 'free', premiumUntil: null, trial: false }); },

    addContact(msg) { db.contacts.push({ ...msg, at: new Date().toISOString() }); save(); }
  };
})();
