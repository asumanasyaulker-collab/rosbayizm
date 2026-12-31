/* Veri katmanı: Firebase doluysa Firestore, değilse tarayıcıda çalışan deneme modu. */
(function () {
  "use strict";
  const FB_VERSION = "13.5.1";

  /* ---------- Deneme modu ---------- */
  function demoStore() {
    const KEY = "ikikalem-deneme";
    const people = { ben: { uid: "ben", name: "Sen" }, diger: { uid: "diger", name: "Partnerin" } };
    let memory = {}, last = 0, authCb = null;
    const subs = new Set();
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return memory; } };
    const write = (db) => {
      memory = db;
      try { localStorage.setItem(KEY, JSON.stringify(db)); }
      catch (e) { if (e && e.name === "QuotaExceededError") throw new Error("Deneme modunda yer kalmadı. Daha küçük bir resim dene."); }
      setTimeout(() => subs.forEach((s) => s()), 0);
    };
    window.addEventListener("storage", (e) => { if (e.key === KEY) subs.forEach((s) => s()); });
    const now = () => (last = Math.max(Date.now(), last + 1));
    const id = () => Math.random().toString(36).slice(2, 12);
    const rows = (path, o = {}) => {
      let r = Object.entries(read()[path] || {}).map(([k, v]) => ({ ...v, id: k, at: v.createdAt || 0, ts: v.createdAt || 0 })).sort((a, b) => a.at - b.at);
      if (o.after) r = r.filter((d) => d.ts > o.after);
      if (o.last) r = r.slice(-o.last);
      if (o.first) r = r.slice(0, o.first);
      return r;
    };
    let who = "ben";
    try { who = sessionStorage.getItem("ikikalem-kim") || "ben"; } catch {}
    const api = {
      demo: true,
      onAuth(cb) { authCb = cb; setTimeout(() => cb(people[who]), 0); },
      swap() { who = who === "ben" ? "diger" : "ben"; try { sessionStorage.setItem("ikikalem-kim", who); } catch {} authCb(people[who]); },
      async signIn() {}, async signOut() {},
      async setName(n) { people[who].name = n; },
      watch(path, o, cb) { const run = () => cb(rows(path, o)); subs.add(run); setTimeout(() => subs.has(run) && run(), 0); return () => subs.delete(run); },
      async list(path, o) { return rows(path, o); },
      async add(path, data) { const db = read(), k = id(); (db[path] = db[path] || {})[k] = { ...data, createdAt: now() }; write(db); return k; },
      async set(path, key, data) { const db = read(); db[path] = db[path] || {}; db[path][key] = { ...(db[path][key] || {}), ...data }; write(db); },
      async del(path, key) { const db = read(); if (db[path]) delete db[path][key]; write(db); },
      async saveChapter(sid, ch, seen, next) {
        const s = (read().stories || {})[sid];
        if ((s.bookedUntil || 0) !== (seen || 0)) throw new Error("STALE");
        await api.add(`stories/${sid}/chapters`, { ...ch, from: seen || null, until: next });
        await api.set("stories", sid, { bookedUntil: next });
      },
      async dropChapter(sid, ch) { await api.del(`stories/${sid}/chapters`, ch.id); await api.set("stories", sid, { bookedUntil: ch.from || null }); },
      async clearChat(sid) { const db = read(); delete db[`stories/${sid}/messages`]; write(db); },
      async deleteStory(sid) { const db = read(); Object.keys(db).forEach((p) => p.startsWith(`stories/${sid}/`) && delete db[p]); delete db.stories[sid]; write(db); }
    };
    return api;
  }

  /* ---------- Firebase ---------- */
  async function firebaseStore(cfg) {
    const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
    const [A, U, F] = await Promise.all(["firebase-app.js", "firebase-auth.js", "firebase-firestore.js"].map((f) => import(base + f)));
    const app = A.initializeApp(cfg), auth = U.getAuth(app), db = F.getFirestore(app);
    const col = (p) => F.collection(db, ...p.split("/"));
    const ref = (p, k) => F.doc(db, ...p.split("/"), k);
    const person = (u) => u && { uid: u.uid, name: u.displayName || (u.email || "").split("@")[0] };
    const row = (d) => { const v = d.data({ serverTimestamps: "estimate" }); return { ...v, id: d.id, ts: v.createdAt || null, at: v.createdAt && v.createdAt.toMillis ? v.createdAt.toMillis() : 0, pending: d.metadata.hasPendingWrites }; };
    const q = (p, o = {}) => {
      const parts = [F.orderBy("createdAt", "asc")];
      if (o.after) parts.push(F.startAfter(o.after));
      if (o.last) parts.push(F.limitToLast(o.last));
      if (o.first) parts.push(F.limit(o.first));
      return F.query(col(p), ...parts);
    };
    const same = (a, b) => (!a && !b) || (a && b && a.isEqual(b));
    const api = {
      demo: false,
      onAuth(cb) { U.onAuthStateChanged(auth, (u) => cb(person(u))); },
      signIn: (mail, pw) => U.signInWithEmailAndPassword(auth, mail, pw),
      signOut: () => U.signOut(auth),
      async setName(n) { await U.updateProfile(auth.currentUser, { displayName: n }); },
      watch: (p, o, cb, fail) => F.onSnapshot(q(p, o), (s) => cb(s.docs.map(row)), fail),
      list: async (p, o) => (await F.getDocsFromServer(q(p, o))).docs.map(row),
      add: async (p, data) => (await F.addDoc(col(p), { ...data, createdAt: F.serverTimestamp() })).id,
      set: (p, k, data) => F.setDoc(ref(p, k), data, { merge: true }),
      del: (p, k) => F.deleteDoc(ref(p, k)),
      saveChapter: (sid, ch, seen, next) => F.runTransaction(db, async (t) => {
        const s = await t.get(ref("stories", sid));
        if (!same(s.data().bookedUntil || null, seen || null)) throw new Error("STALE");
        t.set(F.doc(col(`stories/${sid}/chapters`)), { ...ch, from: seen || null, until: next, createdAt: F.serverTimestamp() });
        t.update(ref("stories", sid), { bookedUntil: next });
      }),
      dropChapter: (sid, ch) => { const b = F.writeBatch(db); b.delete(ref(`stories/${sid}/chapters`, ch.id)); b.update(ref("stories", sid), { bookedUntil: ch.from || null }); return b.commit(); },
      async clearChat(sid) {
        const all = (await F.getDocsFromServer(col(`stories/${sid}/messages`))).docs;
        for (let i = 0; i < all.length; i += 400) { const b = F.writeBatch(db); all.slice(i, i + 400).forEach((d) => b.delete(d.ref)); await b.commit(); }
      },
      async deleteStory(sid) {
        for (const sub of ["messages", "characters", "chapters", "scenes", "typing"]) {
          const all = (await F.getDocs(col(`stories/${sid}/${sub}`))).docs;
          for (let i = 0; i < all.length; i += 400) { const b = F.writeBatch(db); all.slice(i, i + 400).forEach((d) => b.delete(d.ref)); await b.commit(); }
        }
        await F.deleteDoc(ref("stories", sid));
      }
    };
    return api;
  }

  window.openStore = async (cfg) => (cfg && cfg.apiKey && cfg.projectId ? firebaseStore(cfg) : demoStore());
})();
