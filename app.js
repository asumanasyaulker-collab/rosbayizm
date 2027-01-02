(function () {
  "use strict";
  const CFG = window.CONFIG || {}, SITE = CFG.siteAdi || "İki Kalem";
  const app = document.getElementById("app"), toastEl = document.getElementById("toast");
  const MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"], CHAT = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-4-hydrogen"], tired = {}; // sohbette önce iyi yazan model; hakkı dolunca yarım saat hafif olana geçilir
  const CHAPTER_CHARS = 40000, PAGE = 100;
  let store, user = null, stories = null, view = {}, unsubs = [], storiesUnsub = null;

  /* ---------- Yardımcılar ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const fmt = (s) => esc(s).replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  const pref = { get(k) { try { return localStorage.getItem("ikikalem-" + k) || ""; } catch { return ""; } }, set(k, v) { try { localStorage.setItem("ikikalem-" + k, v); } catch {} } };
  let toastT;
  function toast(t) { ([...document.querySelectorAll("dialog[open]")].pop() || document.body).append(toastEl); toastEl.textContent = t; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 4500); }
  function explain(e) {
    const c = (e && e.code) || "";
    if (c.includes("permission-denied")) return "Firebase izin vermedi. firestore.rules içindeki e-postalarla giriş yaptığın e-posta aynı mı, kuralları yayınladın mı?";
    if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return "E-posta veya şifre yanlış.";
    if (c.includes("too-many-requests")) return "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.";
    if (c.includes("network") || c.includes("unavailable")) return "Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.";
    if (c.includes("resource-exhausted")) return "Firebase'in günlük ücretsiz sınırı doldu. Yarın kendiliğinden açılır.";
    return (e && e.message) || "Bir şey ters gitti.";
  }
  const guard = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { console.error(e); toast(explain(e)); } };
  const isImg = (s) => typeof s === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
  const full = (c) => ({ ...(ART.modern(c && c.look) || {}), nation: c && c.nation });
  const portrait = (c, mood) => (c && isImg(c.image) ? c.image : ART.bust(full(c), mood || "sakin"));
  const face = (c, mood) => (c && isImg(c.image) ? c.image : ART.face(full(c), mood || "sakin"));
  function placeBg(sc) {
    if (sc && sc.custom) { const f = (view.scenes || []).find((x) => x.id === sc.custom); if (f && isImg(f.image)) return f.image; }
    return ART.scene(ART.SCENES[sc && sc.id] ? sc.id : gen().scene, sc && sc.time);
  }
  const setBg = (el, sc) => { const u = placeBg(sc); el.style.backgroundImage = `url("${u}")`; if (el.matches(".backdrop,.lobby")) { if (u.startsWith("data:")) el.dataset.photo = 1; else delete el.dataset.photo; el.style.imageRendering = el.dataset.photo ? "auto" : ""; fit(el); } };
  const timeName = (t, now) => (now ? { gunduz: "Gündüz", aksam: "Akşam", gece: "Gece" }[t] || "Gündüz" : ART.TIMES[t] || "Tutulma");
  const placeName = (sc) => (sc.name || ART.SCENES[sc.id] || "Yeni mekân") + (sc.custom ? "" : ", " + timeName(sc.time, /^[gs]_/.test(sc.id)).toLocaleLowerCase("tr"));
  function nameColor(c) {
    const n = c && ART.NATIONS[c.nation]; let h = n ? n[2] : ((c && c.look) || {}).liningColor; if (!/^#[0-9a-f]{6}$/i.test(h || "")) h = "#d8ad5c";
    let p = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); while (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2] < 150) p = p.map((v) => v + (255 - v) * 0.12);
    return `rgb(${p.map(Math.round).join(",")})`;
  }
  const badge = (id, size) => (ART.NATIONS[id] ? `<span class="sig" style="color:${ART.NATIONS[id][2]}">${ART.sigil(id, size)}</span>` : "");
  // Canlı karakterler: saniyede 8 kare
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), live = new Set();
  function animate(cv, get) { live.add({ cv, get, t0: Date.now() }); tickOne([...live].pop()); }
  function tickOne(o) { const [look, mood, action, start] = get2(o); ART.draw(o.cv, look, mood, action, calm.matches ? 6 : Math.floor((Date.now() - (start || o.t0)) / 125)); }
  const get2 = (o) => o.get();
  setInterval(() => { if (document.hidden) return; live.forEach((o) => { if (!o.cv.isConnected) return live.delete(o); if (!calm.matches || o.once !== o.get().join()) { o.once = calm.matches ? o.get().join() : ""; tickOne(o); } }); }, 125);
  // Piksel arka planı tam katlarla büyüt
  function fit(el) { const r = el.getBoundingClientRect(), k = Math.max(1, Math.ceil(Math.max(r.width / 480, r.height / 270))); el.style.backgroundSize = el.dataset.photo ? "cover" : `${480 * k}px ${270 * k}px`; }
  window.addEventListener("resize", () => $$(".backdrop,.lobby").forEach(fit));
  const clock = (ms) => new Date(ms).toLocaleTimeString("tr", { hour: "2-digit", minute: "2-digit" });
  const hourTime = () => { const h = new Date().getHours(); return h < 6 || h >= 20 ? "gece" : h >= 17 ? "aksam" : "gunduz"; };

  function dialog(html, cls = "") {
    const d = document.createElement("dialog"); d.className = cls; d.innerHTML = html; document.body.append(d);
    d.addEventListener("close", () => d.remove());
    d.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) d.close(); });
    d.showModal(); return d;
  }
  function ask(title, text, yes) {
    return new Promise((res) => {
      const d = dialog(`<div class="dlg"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row end"><button class="btn" data-close>Vazgeç</button><button class="btn main" data-yes>${esc(yes)}</button></div></div>`);
      let ok = false; $("[data-yes]", d).onclick = () => { ok = true; d.close(); };
      d.addEventListener("close", () => res(ok));
    });
  }
  async function shrink(file, side, type, maxLen) {
    if (!file || !/^image\//.test(file.type)) throw new Error("Bu dosya bir resim değil.");
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url;
      try { await im.decode(); } catch { throw new Error("Bu resim açılamadı. JPG veya PNG dene."); }
      let s = Math.min(1, side / Math.max(im.width, im.height)), out = "";
      for (let i = 0; i < 10; i++, s *= 0.8) {
        const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        out = c.toDataURL(type, 0.78); if (out.length <= maxLen) return out;
      }
      throw new Error("Resim çok büyük. Daha küçük bir resim dene.");
    } finally { URL.revokeObjectURL(url); }
  }
  function pickFile() { return new Promise((r) => { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.onchange = () => r(i.files[0]); i.click(); }); }

  /* ---------- Yönlendirme ---------- */
  const go = (sid, tab) => { location.hash = sid ? `#/${sid}/${tab || "sohbet"}` : "#/"; };
  function stop() { unsubs.forEach((u) => u()); unsubs = []; view = {}; Music.stop(); }
  function route() {
    if (!user) return login();
    const [, sid, tab] = location.hash.split("/");
    if (!sid) { stop(); return lobby(); }
    if (view.sid !== sid) { stop(); openStory(sid); }
    view.tab = ["sohbet", "karakterler", "kitap"].includes(tab) ? tab : "sohbet";
    if (view.story) frame(); else storyChanged();
  }

  const WORLD = "Yedi ölümcül günah, yedi büyük ülkeyi temsil eder: Ira (öfke), Superbia (kibir), Avaritia (açgözlülük), Luxuria (şehvet), Invidia (haset), Gula (oburluk), Acedia (tembellik).\n\nIra en güçlü ülkedir ve anakaradaki diğer ülkelerin birkaçını sömürgesi yapmıştır.\n\nAcedia hiç kan dökmeden ülkesinden vazgeçince prens isyan çıkarır ve herkesin sürüldüğü adada yeni bir krallık kurmaya karar verir.\n\nHava: Karanlık orta çağ, çöllerle kaplı bir evrende bir ada ülkesi.";
  /* ---------- Tür: her hikâyenin dönemi; mekânları, kıyafetleri, görünümü ve yapay zekâyı belirler ---------- */
  const OWN = "DÜNYA VE KURALLAR bundan farklı bir şey söylüyorsa o geçerlidir.";
  const GENRE = {
    orta: { name: "Orta çağ", text: "Krallıklar, kaleler, kılıç", heroes: ["kumandan", "ortulu"], start: "kral", notes: WORLD, spot: "Kuzey Kulesi", era: `Dönem: orta çağ havasında kurgusal bir dünya. Modern eşya, teknoloji ve kurum yoktur. ${OWN}`, talk: " Orta çağda geçmesi eski ya da ağdalı konuşmayı gerektirmez.", arms: { 4: "Yumruk, hançer", 6: "Kısa silah, yay", 8: "Kılıç, mızrak", 12: "Balta, dev silah" } },
    gunumuz: { name: "Günümüz", text: "Şehir, ev, okul, iş", heroes: ["motor_k", "kispalto_e"], start: "gunluk_k", notes: "", spot: "Köşedeki kafe", hint: "Örneğin: Büyük bir şehirde aynı apartmanda yaşayan iki komşu. Sonbahar. Büyü yok.", era: `Dönem: GÜNÜMÜZ. Telefon, internet, araba, iş, okul ve şehir hayatı olağandır. Krallık, kılıç ya da büyü kendiliğinden ortaya çıkmaz. ${OWN}`, talk: " Bugün yaşayan biri gibi konuş; argoyu abartma.", arms: { 4: "Yumruk", 6: "Bıçak, sopa", 8: "Tabanca", 12: "Tüfek" } },
    gelecek: { name: "Gelecek", text: "Siberpunk, neon, makineler", heroes: ["gecebicagi_k", "sibernetik_e"], start: "kurye_k", notes: "", spot: "Alt kattaki kulüp", hint: "Örneğin: Yağmurun hiç dinmediği dev bir şehir. Her şeyin sahibi şirketler. Herkesin bedeninde bir makine parçası var.", era: `Dönem: GELECEK, siberpunk havası. Dev şehirler, güçlü şirketler, sibernetik parçalar, yapay zekâ ve neon ışıkları olağandır. Krallık ya da büyü kendiliğinden ortaya çıkmaz. ${OWN}`, talk: " Gelecekte geçmesi teknik terim yığmayı gerektirmez; sokaktaki biri gibi konuş.", arms: { 4: "Yumruk, bıçak", 6: "Tabanca", 8: "Katana, enerji tüfeği", 12: "Ağır silah, mekanik kol" } },
    serbest: { name: "Serbest", text: "Hepsi bir arada, kuralı siz koyun", heroes: ["gecebicagi_k", "kumandan"], start: "gunluk_k", notes: "", spot: "Eski liman", hint: "Nasıl bir dünya? Hangi dönem? Büyü var mı? Birkaç cümle yeter.", era: "Dönemi ve türü DÜNYA VE KURALLAR kısmından ve sohbetten anla; ona uymayan eşya, kurum ya da sözcük kullanma.", talk: " Hikâyenin dönemi ne olursa olsun ağdalı konuşma.", arms: { 4: "Yumruk, hançer", 6: "Kısa silah, yay", 8: "Kılıç, tabanca", 12: "Balta, ağır silah" } }
  };
  Object.keys(GENRE).forEach((k) => Object.assign(GENRE[k], ART.GENRES[k] || { scene: "g_cati", sets: null }));
  const gid = (st) => (st && GENRE[st.genre] ? st.genre : "orta"), gen = (st) => GENRE[gid(st || view.story)];
  const dress = (k) => { document.documentElement.dataset.tur = k; pref.set("tur", k); }; // sitenin renkleri ve yazısı
  // Başka dönemin parçası mı? Takımlarda geçenler ve o döneme çizilenler o türe aittir.
  const ERA = ["top", "sleeve", "hands", "bottom", "feet", "cloak", "shoulder", "belt", "item", "extras"], used = {};
  function fits(g, k, v) {
    if (!GENRE[g].sets || !ERA.includes(k) || (k === "extras" && ART.YUZ.includes(v))) return true;
    const isNew = (ART.ERA[k] || []).includes(v); if (g === "orta") return !isNew; if (isNew || v === "yok") return true;
    const u = (used[g] = used[g] || GENRE[g].sets.flatMap((n) => Object.values(ART.OUTFITS[n])).flatMap((o) => [o, o.k || {}, o.e || {}]));
    return u.some((o) => (k === "extras" ? (o.extras || []).includes(v) : o[k] === v));
  }

  const porch = (g) => `${g === "orta" ? `<div class="banners" aria-hidden="true">${Object.entries(ART.NATIONS).filter(([k]) => k !== "ada").map(([k, n]) => `<span style="background:${n[2]}">${ART.sigil(k, 33)}</span>`).join("")}</div>` : ""}<canvas class="actor l"></canvas><canvas class="actor r"></canvas>`;
  function wake(g) { GENRE[g].heroes.forEach((h, i) => animate($(i ? ".actor.r" : ".actor.l"), () => [ART.PRESETS[h][1], "sakin", "", 0])); }
  function login() {
    stop(); document.title = SITE;
    const g = GENRE[pref.get("tur")] ? pref.get("tur") : "orta"; dress(g);
    app.innerHTML = `<main class="lobby login">${porch(g)}
      <form class="sheet"><h1>${esc(SITE)}</h1><p>İkinize ait hikâyelere devam etmek için giriş yap.</p>
      <label class="field">E-posta<input name="mail" type="email" autocomplete="username" required></label>
      <label class="field">Şifre<input name="pw" type="password" autocomplete="current-password" required></label>
      <button class="btn main">Giriş yap</button><p class="err" role="alert" hidden></p></form></main>`;
    setBg($(".lobby"), { id: GENRE[g].scene, time: hourTime() }); wake(g);
    $("form").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, b = $(".btn", f), er = $(".err", f); b.disabled = true; er.hidden = true;
      try { await store.signIn(f.mail.value.trim(), f.pw.value); } catch (x) { er.textContent = explain(x); er.hidden = false; b.disabled = false; }
    };
  }

  function lobby() {
    document.title = SITE;
    const list = (stories || []).slice().reverse(), g = gid(list[0]); dress(g);
    app.innerHTML = `<main class="lobby">${porch(g)}
      <div class="sheet"><h1>${esc(SITE)}</h1><p>${list.length ? "Hangi hikâyeye devam ediyorsunuz?" : "Henüz hikâyeniz yok. İlkini başlatın."}</p>
      ${store.demo ? `<p class="demo-note">Deneme modundasın. Yazdıkların sadece bu tarayıcıda kalır. İkinizin de girebilmesi için README dosyasındaki kurulumu yap.</p>` : ""}
      ${[...new Set(list.map(gid))].map((k) => `<section class="shelf" data-tur="${k}"><h2>${GENRE[k].name}</h2><ul class="stories">${list.filter((s) => gid(s) === k).map((s) => `<li><button data-open="${esc(s.id)}"><span>${esc(s.title)}</span></button></li>`).join("")}</ul></section>`).join("")}
      <button class="btn main" data-new>Yeni hikâye</button>
      <div class="lobby-foot"><span class="hint push">${esc(user.name)} olarak girdin</span>${footButtons()}</div></div></main>`;
    setBg($(".lobby"), { id: GENRE[g].scene, time: hourTime() }); wake(g);
    $$("[data-open]").forEach((b) => { const s = list.find((x) => x.id === b.dataset.open); setBg(b, s.scene && !s.scene.custom ? s.scene : { id: gid(s) === "orta" ? "arsiv" : gen(s).scene, time: "aksam" }); b.onclick = () => go(s.id); });
    $("[data-new]").onclick = () => storyForm();
    wireFoot(app);
  }
  const footButtons = () => `<button class="btn quiet" data-settings>Ayarlar</button>` + (store.demo ? `<button class="btn quiet" data-swap>Diğer oyuncuya geç</button>` : `<button class="btn quiet" data-out>Çıkış yap</button>`);
  function wireFoot(el) {
    const a = $("[data-settings]", el), b = $("[data-swap]", el), c = $("[data-out]", el);
    if (a) a.onclick = settings; if (b) b.onclick = () => store.swap(); if (c) c.onclick = guard(() => store.signOut());
  }

  function storyForm(s) {
    let g = s ? gid(s) : "orta";
    const d = dialog(`<form method="dialog"><h2>${s ? "Hikâyeyi düzenle" : "Yeni hikâye"}</h2>
      <fieldset class="genres"><legend>Türü</legend><div class="places">${Object.entries(GENRE).map(([k, x]) => `<button type="button" data-genre="${k}"><span><b>${x.name}</b>${x.text}</span></button>`).join("")}</div><p class="hint">${s ? "Değiştirirsen mekânlar, kıyafetler ve yapay zekânın dili yeni türe geçer. Yazdıklarınız ve karakterler olduğu gibi kalır." : "Mekânlar, kıyafetler ve yapay zekânın dili buna göre gelir. Her hikâyenin sohbeti, karakterleri ve kitabı ayrıdır."}</p></fieldset>
      <label class="field">Hikâyenin adı<input name="title" maxlength="90" required value="${esc(s && s.title)}"></label>
      <label class="field">Dünya ve kurallar <small>İsteğe bağlı. Dönem, önemli yerler, kurallar. Yapay zekâ bunu okur.</small><textarea name="notes" rows="7" maxlength="6000">${esc(s ? s.notes : WORLD)}</textarea></label>
      <div class="row end">${s ? `<button type="button" class="btn quiet danger push" data-del>Hikâyeyi sil</button>` : ""}<button type="button" class="btn" data-close>Vazgeç</button><button class="btn main" value="ok">${s ? "Kaydet" : "Hikâyeyi başlat"}</button></div></form>`, "wide");
    const ta = $("textarea", d), mark = () => { d.dataset.tur = g; $$("[data-genre]", d).forEach((b) => b.setAttribute("aria-pressed", b.dataset.genre === g)); ta.placeholder = GENRE[g].hint || ""; }; mark();
    $$("[data-genre]", d).forEach((b) => { const k = b.dataset.genre; setBg(b, { id: GENRE[k].scene, time: k === "gelecek" ? "gece" : "aksam" }); b.onclick = () => { if (!s && ta.value.trim() === GENRE[g].notes.trim()) ta.value = GENRE[k].notes; g = k; mark(); }; });
    $("form", d).onsubmit = guard(async (e) => {
      e.preventDefault(); const f = e.target, data = { title: f.title.value.trim(), notes: f.notes.value.trim(), genre: g }; if (!data.title) return;
      d.close();
      if (s) await store.set("stories", s.id, data);
      else { const id = await store.add("stories", { ...data, scene: { id: GENRE[g].scene, time: g === "gelecek" ? "gece" : "gunduz" }, bookedUntil: null }); go(id, "karakterler"); }
    });
    if (s) $("[data-del]", d).onclick = guard(async () => {
      d.close();
      if (await ask("Hikâye silinsin mi?", `"${s.title}" içindeki bütün mesajlar, karakterler ve kitap bölümleri ikiniz için de kalıcı olarak silinir.`, "Kalıcı olarak sil")) { go(); await store.deleteStory(s.id); toast("Hikâye silindi."); }
    });
  }

  const VER = ((document.querySelector('script[src*="app.js"]') || {}).src || "").split("v=")[1] || "";
  async function freshen() {
    if (document.hidden || !VER) return;
    try {
      const now = ((await (await fetch("index.html?t=" + Date.now(), { cache: "no-store" })).text()).match(/app\.js\?v=(\d+)/) || [])[1]; if (!now || +now <= +VER) return;
      const ta = $(".write textarea"), busy = document.querySelector("dialog[open]") || (ta && ta.value.trim()) || view.draft || Object.keys(view.busy || {}).length;
      if (busy) return; if (sessionStorage.getItem("ikikalem-yeni") === now) return toast("Sitenin yeni sürümü var. Sayfayı yenile."); sessionStorage.setItem("ikikalem-yeni", now); location.reload();
    } catch {}
  }
  document.addEventListener("visibilitychange", freshen); setInterval(freshen, 180000);
  function settings() {
    const d = dialog(`<form method="dialog"><h2>Ayarlar</h2>
      <label class="field">Görünen adın<input name="name" maxlength="40" value="${esc(user.name)}"></label>
      <h3>Yapay zekâ</h3><p>Anlatıcı, NPC'ler ve kitap Google'ın Gemini'siyle çalışır. Açmak için ücretsiz bir anahtar gerekir:</p>
      <ol class="how"><li><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio'yu aç</a> ve Google hesabınla gir.</li><li>"Create API key" düğmesine bas, çıkan anahtarı kopyala.</li><li>Aşağıya yapıştır, "Dene"ye bas, sonra kaydet.</li></ol>
      <label class="field">Gemini anahtarı <small>Sadece bu tarayıcıda saklanır. Birinizde olması yeter, ama o kişi sitedeyken çalışır. Ücretsiz kullanımda Google, gönderilen metinleri ürünlerini geliştirmek için kullanabilir.</small><input name="key" type="password" autocomplete="off" value="${esc(pref.get("key"))}"></label>
      <p><button type="button" class="btn" data-try>Dene</button> <span data-res role="status"></span></p>
      <label class="field">Kitabı yazan model<input name="model" list="models" value="${esc(pref.get("model") || MODELS[0])}"></label><datalist id="models">${MODELS.map((m) => `<option value="${m}">`).join("")}</datalist>
      <p><small>Site sürümü: ${VER}</small></p><div class="row end"><button type="button" class="btn" data-close>Vazgeç</button><button class="btn main">Kaydet</button></div></form>`);
    $("[data-try]", d).onclick = async (e) => {
      const k = $("[name=key]", d).value.trim(), out = $("[data-res]", d), b = e.target; if (!k) { out.textContent = "Önce anahtarı yapıştır."; return; }
      b.disabled = true; out.textContent = "Deneniyor…"; try { await gemini('Yalnızca şu JSON\'u ver: {"text":"tamam"}', { json: true, key: k }); out.textContent = "Çalışıyor. Kaydetmeyi unutma."; } catch (x) { out.textContent = x.message; } b.disabled = false;
    };
    $("form", d).onsubmit = guard(async (e) => {
      e.preventDefault(); const f = e.target, n = f.elements.name.value.trim();
      pref.set("key", f.key.value.trim()); pref.set("model", f.model.value.trim()); d.close();
      if (n && n !== user.name) { await store.setName(n); user.name = n; }
      toast("Ayarlar kaydedildi."); route();
    });
  }

  /* ---------- Hikâye ---------- */
  function openStory(sid) {
    view = { sid, limit: PAGE, chars: [], scenes: [], msgs: null, chapters: [], voice: pref.get("voice-" + sid), mood: "sakin", page: null, seenTyping: false, fx: {}, action: "", typN: {}, busy: {}, rolled: {}, again: {}, liveId: {}, liveMood: {}, show: "", think: false };
    app.innerHTML = `<p class="loading">Hikâye açılıyor…</p>`;
    const p = `stories/${sid}/`, mine = view;
    const w = (path, o, cb) => unsubs.push(store.watch(p + path, o, (r) => { if (view === mine) cb(r); }, (e) => toast(explain(e))));
    w("characters", {}, (r) => { view.chars = r; if (view.tab === "karakterler") frame(); else if (view.tab === "sohbet") { voices(); drawLog(); drawStage(); } });
    w("scenes", {}, (r) => { view.scenes = r; if (view.tab === "sohbet") drawStage(); });
    w("chapters", {}, (r) => { const n = view.chapters.length; view.chapters = r; if (view.tab === "kitap" && !view.draft) { if (n !== r.length) view.page = r.length ? r.length - 1 : null; frame(); } else if (view.tab === "sohbet") drawLog(); });
    w("typing", {}, (r) => {
      r.filter((x) => x.id !== user.uid).forEach((o) => {
        if (view.seenTyping && o.n && o.n !== view.typN[o.id]) { view.typing = o.name; drawTyping(); clearTimeout(view.typT); view.typT = setTimeout(() => { if (view === mine) { view.typing = ""; drawTyping(); } }, o.id === "npc" ? 20000 : 6000); }
        view.typN[o.id] = o.n;
        const e = o.live; if (e && e.id !== view.liveId[o.id]) { view.liveId[o.id] = e.id; if (view.seenTyping) liveEmote(e); }
      });
      view.seenTyping = true;
    });
    watchLog();
  }
  let logUnsub;
  function watchLog() {
    if (logUnsub) logUnsub();
    const mine = view;
    logUnsub = store.watch(`stories/${view.sid}/messages`, { last: view.limit }, (r) => {
      if (view !== mine) return;
      const newest = r[r.length - 1], prev = view.msgs && view.msgs[view.msgs.length - 1];
      if (view.msgs && newest && (!prev || newest.id !== prev.id) && newest.by !== user.uid) { view.typing = ""; if (document.hidden) { view.unread = (view.unread || 0) + 1; title(); } }
      if (view.msgs && newest && (!prev || newest.at > prev.at)) r.filter((m) => m.kind === "dice" && (!prev || m.at > prev.at || m.id === newest.id)).forEach(struck); if (view.msgs && newest && (!prev || newest.at > prev.at)) r.filter((m) => m.kind === "ic" && !m.edited && (!prev || m.at > prev.at || m.id === newest.id)).forEach((m) => { perform(m); if (m.ask && m.by !== user.uid && pref.get("key")) askNpcs(m.ask); });
      if (!view.msgs) r.forEach((m) => m.kind === "dice" && (view.rolled[m.id] = 1));
      if (!r.length && (view.msgs || []).length) { view.narrTry = 0; view.fx = {}; view.liveMood = {}; }
      view.msgs = r; if (view.tab === "sohbet") { drawTyping(); drawLog(); drawStage(); }
    }, (e) => toast(explain(e)));
    unsubs.push(logUnsub);
  }
  // Eylem ya da ifadeye dokununca mesaj beklemeden partnerin sahnesinde de görünür
  function sendLive(char, mood, action) { store.set(`stories/${view.sid}/typing`, user.uid, { live: { id: Date.now() + "-" + Math.random().toString(36).slice(2, 6), char, mood, action: action || "" }, name: user.name, createdAt: 1 }).catch((x) => toast("Eylem gönderilemedi. " + explain(x))); }
  function liveEmote(e) {
    const c = view.chars.find((x) => x.id === e.char), a = ART.ACTIONS[e.action], mine = view; if (!c || c.owner === user.uid) return;
    view.show = c.id; if (ART.MOODS[e.mood]) view.liveMood[c.id] = e.mood;
    if (a && canDo(c.look, e.action)) { view.fx[c.id] = { start: 0, len: 6000, until: Infinity, action: e.action }; view.emote = `${c.name} ${a[1]}`; clearTimeout(view.emT); view.emT = setTimeout(() => { if (view === mine) { view.emote = ""; drawTyping(); } }, 6000); }
    if (view.tab === "sohbet") { drawTyping(); drawStage(); }
  }
  function perform(m) { if (m.by !== user.uid) view.show = ""; delete view.liveMood[m.char]; if (view.fx[m.char] && view.fx[m.char].id === m.id) return; const t = Date.now(), len = Math.min(7000, 1300 + m.text.length * 45), a = ART.ACTIONS[m.action]; view.fx[m.char] = a ? { id: m.id, start: 0, len: a[2] ? Infinity : 4500, until: Infinity, action: m.action } : { id: m.id, start: t, until: t + len, action: !m.think ? "konus" : canDo((view.chars.find((x) => x.id === m.char) || {}).look || {}, "dusun") ? "dusun" : "" }; }
  function acting(c, last) { if (c.hp === 0) return ["biat", 1]; const f = view.fx[c.id]; if (f) { if (!f.start && !document.hidden) { f.start = Date.now(); f.until = f.start + f.len; } if (Date.now() < f.until) return [f.action, f.start]; return ["", 0]; } const a = last && ART.ACTIONS[last.action]; return a && a[2] ? [last.action, 1] : ["", 0]; }
  function title() { if (view.story) document.title = (view.unread ? `(${view.unread}) ` : "") + view.story.title; }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && view.unread) { view.unread = 0; title(); } });

  function storyChanged() {
    if (!view.sid || !stories) return;
    const s = stories.find((x) => x.id === view.sid);
    if (!s) { app.innerHTML = `<main class="lobby"><div class="sheet"><h1>Bulunamadı</h1><p>Bu hikâye silinmiş ya da bağlantı yanlış.</p><button class="btn main">Hikâyelere dön</button></div></main>`; $(".btn").onclick = () => go(); return; }
    const first = !view.story, old = view.story; view.story = s; dress(gid(s)); title(); tune(old);
    if (first) return frame();
    if (old.title !== s.title) $(".bar h1").textContent = s.title;
    if (view.tab === "sohbet") { if (old.narrator !== s.narrator) voices(); drawStage(); }
  }

  /* ---------- Müzik: hangi parçanın çaldığı hikâyede durur, sesi herkes kendi cihazında açar ---------- */
  const hears = () => pref.get("muzik") === "acik";
  function tune(old) {
    const m = view.story.music || {}, was = (old && old.music) || {}; Music.volume(+(pref.get("ses") || 50) / 100);
    if (hears()) (m.id ? Music.play(m.id) : Promise.resolve(Music.stop())).catch((e) => toast(e.message));
    if (old && m.at !== was.at && m.by !== user.uid) toast(!m.id ? "Müzik durduruldu." : `Müzik: ${(Music.TRACKS[m.id] || [""])[0]}.${hears() ? "" : " Duymak için ♪ düğmesine dokun."}`);
    note();
  }
  function note() { const b = $("[data-music]"); if (b && view.story) { const on = !!(view.story.music && view.story.music.id); b.classList.toggle("on", on && hears()); b.classList.toggle("wait", on && !hears()); } }
  function musicBox() {
    const d = dialog(`<div class="dlg"><h2>Müzik</h2><p>Seçtiğin parça ikinizde de çalar.</p><div class="tunes">${Object.entries(Music.TRACKS).map(([k, t]) => `<button type="button" data-tune="${k}"><b>${t[0]}</b><span>${t[1]}</span></button>`).join("")}<button type="button" data-tune=""><b>Sessizlik</b><span>Müziği ikinizde de durdurur.</span></button></div>
      <label class="check"><input type="checkbox" data-hear> Bu cihazda çalsın</label><label class="field">Ses <small>Sadece bu cihazda.</small><input type="range" min="0" max="100" step="5" data-vol></label><div class="row end"><button type="button" class="btn" data-close>Kapat</button></div></div>`);
    const paint = () => { const id = (view.story && view.story.music && view.story.music.id) || ""; $$("[data-tune]", d).forEach((b) => b.setAttribute("aria-pressed", b.dataset.tune === id)); $("[data-hear]", d).checked = hears(); $("[data-vol]", d).value = pref.get("ses") || 50; note(); };
    $$("[data-tune]", d).forEach((b) => (b.onclick = guard(async () => {
      const id = b.dataset.tune || null; if (id) { pref.set("muzik", "acik"); Music.volume(+(pref.get("ses") || 50) / 100); Music.play(id).catch((e) => toast(e.message)); } else Music.stop();
      view.story = { ...view.story, music: { id, by: user.uid, at: Date.now() } }; paint(); await store.set("stories", view.sid, { music: view.story.music });
    })));
    $("[data-hear]", d).onchange = (e) => { pref.set("muzik", e.target.checked ? "acik" : ""); if (e.target.checked) tune(view.story); else Music.stop(); note(); };
    $("[data-vol]", d).oninput = (e) => { pref.set("ses", e.target.value); Music.volume(+e.target.value / 100); };
    paint();
  }

  function frame() {
    if (!view.story) return;
    const tabs = { sohbet: "Sohbet", karakterler: "Karakterler", kitap: "Kitap" };
    if (view.shown === "sohbet" && $(".write textarea")) view.text = $(".write textarea").value;
    view.shown = view.tab;
    app.innerHTML = `<div class="story"><header class="bar"><button data-home>Hikâyeler</button><h1>${esc(view.story.title)}</h1>
      <nav aria-label="Hikâye bölümleri">${Object.entries(tabs).map(([k, v]) => `<button data-tab="${k}" ${k === view.tab ? 'aria-current="page"' : ""}>${v}</button>`).join("")}</nav>
      ${view.tab === "sohbet" ? `<button data-place>Mekân</button>` : ""}<button data-music class="music" aria-label="Müzik" title="Müzik">♪</button><button data-menu>Menü</button></header><div class="body" style="display:contents"></div></div>`;
    $("[data-home]").onclick = () => go();
    $$("[data-tab]").forEach((b) => (b.onclick = () => go(view.sid, b.dataset.tab)));
    if ($("[data-place]")) $("[data-place]").onclick = places;
    $("[data-music]").onclick = musicBox; note();
    $("[data-menu]").onclick = () => {
      const d = dialog(`<div class="dlg"><h2>${esc(view.story.title)}</h2><button class="btn quiet" data-edit>Hikâyeyi düzenle</button><br><button class="btn quiet" data-reset>Sohbeti sıfırla</button><br>${footButtons().replace(/<\/button>/g, "</button><br>")}<div class="row end"><button class="btn" data-close>Kapat</button></div></div>`);
      $("[data-edit]", d).onclick = () => storyForm(view.story); $("[data-reset]", d).onclick = resetChat; wireFoot(d);
      $$(".btn.quiet", d).forEach((b) => b.addEventListener("click", () => d.close()));
    };
    ({ sohbet: chat, karakterler: cast, kitap: book })[view.tab]($(".body"));
  }

  /* ---------- Sohbet ---------- */
  function chat(root) {
    root.innerHTML = `<main class="stage"><div class="backdrop"></div><figure class="actor-slot l" style="margin:0"></figure><section class="chat"><div class="log" tabindex="0" role="log" aria-label="Mesajlar"></div><div class="typing" aria-live="polite"></div>
      <form class="composer"><div class="voices" role="group" aria-label="Kim olarak yazıyorsun"></div><div class="moods" role="group" aria-label="Yüz ifadesi"></div><div class="moods acts" role="group" aria-label="Eylem"></div><div class="moods npcs" role="group" aria-label="NPC konuştur"></div><div class="write"><button type="button" class="btn dice" data-dice aria-label="Zar at" title="Zar at"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 1.5 21.5 7v10L12 22.5 2.5 17V7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 1.5 6.5 15h11zM2.5 7l4 8M21.5 7l-4 8M2.5 17l4-2 5.5 7.5 5.5-7.5 4 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button><textarea rows="1" maxlength="8000" aria-label="Mesajın"></textarea><button class="btn main">Gönder</button></div></form></section><figure class="actor-slot r" style="margin:0"></figure></main>`;
    const ta = $("textarea", root), form = $("form", root); $("[data-dice]", root).onclick = () => diceBox();
    const grow = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 6 + "px"; ta.style.overflowY = ta.scrollHeight > ta.clientHeight + 1 ? "auto" : "hidden"; };
    ta.value = view.text || "";
    let lastPing = 0;
    ta.oninput = () => { grow(); if (ta.value && Date.now() - lastPing > 4000) { lastPing = Date.now(); store.set(`stories/${view.sid}/typing`, user.uid, { n: lastPing, name: user.name, createdAt: 1 }).catch(() => {}); } };
    ta.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !matchMedia("(hover: none)").matches) { e.preventDefault(); form.requestSubmit(); } };
    form.onsubmit = (e) => {
      e.preventDefault(); const v = currentVoice(), act = v.id ? view.action : "", text = ta.value.trim() || (act ? `*${ART.ACTIONS[act][1]}*` : ""); if (!text) return;
      const base = { by: user.uid, byName: user.name, text };
      const m = v === "narr" ? { ...base, kind: "narr" } : v === "ooc" ? { ...base, kind: "ooc" } : { ...base, kind: "ic", char: v.id, charName: v.name, mood: view.mood, ...(act ? { action: act } : {}), ...(view.think && ta.value.trim() ? { think: true } : {}) };
      const hasKey = !!pref.get("key"), clear = () => { ta.value = ""; view.text = ""; grow(); };
      if (v === "narr" && hasKey && aiNarr()) { if (view.busy[NARR]) return toast("Anlatıcı zaten yazıyor."); clear(); view.stick = true; narrate({ forced: true, wish: text }).then((ok) => { const box = $(".write textarea"); if (!ok && box && !box.value) { box.value = text; box.oninput(); } }); return; }
      if (act || m.think) { view.action = ""; view.think = false; voices(); }
      const called = v === "ooc" || m.think ? [] : wanted(text).map((c) => c.id); if (v.id && !m.think && !called.length && narrDue()) called.push(NARR);
      if (called.length && !hasKey) m.ask = called;
      ta.value = ""; view.text = ""; grow(); view.stick = true; lastPing = 0; ta.focus();
      store.add(`stories/${view.sid}/messages`, m).then(() => called.length && hasKey && askNpcs(called, m)).catch((x) => { if (!ta.value) { ta.value = text; grow(); } toast("Mesaj gönderilemedi. " + explain(x)); });
    };
    view.stick = true; view.bgKey = null; voices(); grow(); drawStage(); drawTyping(); drawLog();
  }
  const myChars = () => view.chars.filter((c) => c.owner === user.uid);
  /* ---------- NPC'ler ---------- */
  const npcs = () => view.chars.filter((c) => c.owner === "npc");
  function needKey() { settings(); }
  // Mesaj hangi NPC'leri konuşturmalı?
  const named = (text) => wanted(text, true);
  function wanted(text, only) {
    // Tam ad, kesme işaretli ek ("Borak'a") ya da büyük harfle başlayıp kısa ek alan ad ("Borakı") sayılır
    const words = [...text.matchAll(/([\p{L}\p{N}]+)(['’]?)/gu)].map((m) => ({ low: m[1].toLocaleLowerCase("tr"), big: m[1][0] !== m[1][0].toLocaleLowerCase("tr") }));
    const hit = npcs().filter((c) => c.when !== "cagir" && c.name.toLocaleLowerCase("tr").split(/[^\p{L}\p{N}]+/u).some((w) => w.length > 2 && words.some((x) => x.low === w || (x.big && x.low.startsWith(w) && x.low.length - w.length <= 3 && w.length > 3))));
    if (only) return hit;
    // Adı geçmese de az önce konuşan NPC ile sohbet sürer; söz başka bir karaktere söylendiyse sürmez
    const near = (view.msgs || []).filter((m) => m.kind === "ic" && !m.think).slice(-4).reverse().map((m) => npcs().find((c) => c.id === m.char)).find((c) => c && c.when !== "cagir" && !away(c));
    const toOther = view.chars.some((c) => c.owner !== "npc" && c.id !== currentVoice().id && c.name.toLocaleLowerCase("tr").split(/[^\p{L}\p{N}]+/u).some((w) => w.length > 2 && words.some((x) => x.low === w)));
    return [...new Set([...hit, ...(near && !hit.length && !toOther ? [near] : []), ...npcs().filter((c) => c.when === "kendi" && !away(c))])].slice(0, 2);
  }
  // çocuk karakter varsa yapay zekâya giden değişmez kural
  const canDo = (look, act) => !ART.isKid(look) || (look.build === "bebek" ? ["gul", "agla"].includes(act) : act !== "sigara");
  // Aşk sahnelerinin üslubu: yalnızca yetişkin karakterler, örtülü anlatım
  const moodRule = `
- HAVAYI OKU: Yazmadan önce son mesajlarda ne olduğuna bak: kavga, tehdit, korku, kırgınlık, yas, şaka, resmiyet, sükûnet, sevgi. Kim kime kızgın, kim çekiniyor, kim neyi gizliyor? Tepkin buna uysun. Gerginlik varsa gergin kalsın; kendiliğinden yumuşatma, şakaya vurma, romantikleştirme. Kavga ya da yakın durma cinsel gerilim demek değildir.`;
  const ROMANCE = /(^|[^\p{L}])(öp(?!üş?tür)|dudak|arzu|şehvet|tutku|okşa|soyun|çıplak|seviş|baştan çıkar|cinsel|erot|yatağ?a (at|çek|uzan)|koynun|teninde|tenine)/iu;
  const romantic = (extra = "") => ROMANCE.test(extra) || (view.msgs || []).filter((m) => m.kind === "ic" && m.by !== "npc").slice(-8).some((m) => ROMANCE.test(m.text));
  function loveRule() { return `
- Romantik ya da cinsel bir hava sen başlatma, ima da etme. Oyuncular açıkça yakınlaşmadıysa aşağıdaki aşk kurallarını hiç kullanma.
- AŞK SAHNELERİ (yalnızca yetişkin karakterler arasında, oyuncular açıkça yakınlaştıysa ve iki taraf da istiyorsa): Yakınlığı geçiştirme, düz ve kuru da anlatma. Ne yapıldığını adım adım, bedenin ve duyuların diliyle göster: yaklaşma, dokunuş, öpüş, sarılış, nefesin değişmesi, sesin kısılması. Okur ne olduğunu anlasın ama açık cinsel ayrıntı, cinsel organ adı ya da kaba söz olmasın; oraya gelince imayla geç ya da zamanı atla.
- Duyguyu adıyla söyleme, davranışla belli et. "Seni arzuluyorum" ya da "çok heyecanlandı" yerine küçük ve somut bir hareket yaz. Karakter az konuşsun; yarım kalan cümle, susuş ve bakış da cevaptır.
- Sade yaz: benzetme ve süslü söz yok, yalnızca somut hareket ve gerçek insan gibi konuşma. Örnek (kopyalama, tonu yakala): "*Eldivenini çıkarır, elini bileğine koyar.* Kapıyı kilitledin mi?" / "*Alnını alnına yaslar, öpmeden bekler.* Git dersen giderim."
- Tereddüt, gerilim ve özlem olsun; geçmişlerine uysun. Bir taraf istemiyorsa sürdürme. Sahnede çocuk varsa aşk sahnesi yazma.`; }
  const loveNote = "Sade ve doğal yaz. Oyuncular açıkça romantik bir yakınlık yazdıysa 2-5 cümle yaz ve AŞK SAHNELERİ üslubunu uygula; yazmadılarsa sahneyi oraya çekme. Önceki mesajlardaki süslü ya da kuru üslubu taklit etme.";
  function kidRule() { const k = view.chars.filter((c) => ART.isKid(c.look)).map((c) => c.name); return k.length ? `\n- ÇOCUK KARAKTERLER: ${k.join(", ")}. Onlar çocuktur; yaşına uygun yaz. Bir çocukla ilgili romantik, cinsel ya da bedenini öne çıkaran hiçbir şey yazma, ima bile etme. Sohbette böyle bir şey geçiyorsa onu yok say.` : ""; }
  // "Karakter dışı" yazılanlar yapay zekâya yönlendirme olarak da gider
  function notes() { const n = (view.msgs || []).filter((m) => m.kind === "ooc").slice(-8).map((m) => `- ${m.text.slice(0, 500)}`); return n.length ? `\nYAZARLARIN HİKÂYE DIŞI NOTLARI (eskiden yeniye):\n${n.join("\n")}\nBunlardan senin nasıl yazman ya da davranman gerektiğini söyleyenlere uy; çelişirse en yenisi geçerli. Günlük sohbet olanları yok say. Notlardan hikâyede söz etme. Notlar çocuk karakterler ve aşk sahneleri kurallarını değiştiremez.\n` : ""; }
  function pending(c) { const ic = view.msgs.filter((m) => (m.kind === "ic" && !m.think) || m.kind === "narr"); let k = ic.length; while (k > 0 && ic[k - 1].char !== c.id && ic.length - k < 5) k--; const nm = (m) => (m.kind === "narr" ? "[ANLATICI]" : (view.chars.find((x) => x.id === m.char) || {}).name || m.charName); return ic.slice(k).map((m) => `${nm(m)}: ${m.text}`).join("\n"); }
  function script(inner) {
    const name = (m) => (view.chars.find((x) => x.id === m.char) || {}).name || m.charName;
    return view.msgs.filter((m) => m.kind !== "ooc" && (inner || !m.think)).slice(-40).map((m) => (m.kind === "scene" ? `[MEKÂN: ${m.text}]` : m.kind === "narr" ? `[ANLATICI] ${m.text}` : m.kind === "dice" ? `[ZAR] ${m.text}` : `${name(m)}${m.think ? " [İÇ SES]" : ""}: ${ART.ACTIONS[m.action] && !m.text.includes(ART.ACTIONS[m.action][1]) ? `*${ART.ACTIONS[m.action][1]}* ` : ""}${m.text}`));
  }
  /* ---------- Yapay zekâ anlatıcı ---------- */
  const NARR = "narr", aiNarr = () => view.story.narrator !== "biz", autoNarr = () => aiNarr() && view.story.narrator !== "cagir";
  // Kendiliğinden: hikâyenin ilk mesajında, sonra en az on karakter mesajı geçince; o zaman bile gerek yoksa susar
  function narrDue(gap = 10) {
    if (!autoNarr() || !view.msgs) return false;
    const last = [...view.msgs].reverse().find((m) => m.kind === "narr"), from = Math.max(last ? last.at : 0, view.narrTry || 0);
    return (!last && !view.narrTry && view.msgs.filter((m) => m.kind === "ic").length < 3) || view.msgs.filter((m) => m.kind === "ic" && m.at > from).length + 1 >= gap;
  }
  function narrPrompt(wish, forced, fix) {
    const land = (x) => (ART.NATIONS[x.nation] ? ` (${ART.NATIONS[x.nation][0]}, ${ART.NATIONS[x.nation][1].toLocaleLowerCase("tr")})` : ""), all = view.chars.map((x) => x.name).join(", ") || "oyuncular", love = romantic(wish);
    return `Bir rol yapma hikâyesinin ANLATICISISIN. Karakterleri iki gerçek insan oynuyor; sen dünyayı anlatıyorsun.
${gen().era}

Kurallar:
- Görevin DÜNYA: mekân, hava, ışık, sesler, eşyalar, kalabalığın genel hali, olanların çevredeki etkisi. Üçüncü kişi ağzından, sade ve somut yaz; benzetme yığma. 1-3 cümle yeter.
- KARAKTERLER SENİN DEĞİL: ${all}. Hiçbirinin yerine konuşma, hareket etme, karar verme; ne düşündüğünü ya da hissettiğini yazma. NPC'ler de buna dahil, onlar kendileri konuşur. Tırnak içinde söz ya da konuşma çizgisi kullanma. Cümleye karakter adıyla başlama.
- Böyle yazma: "Elif öfkeyle ayağa kalktı ve 'Git buradan' dedi." Böyle yaz: "Masadaki kadeh devrildi, şarap tahtaların arasına sızdı. Yan masadakiler konuşmayı kesti."${moodRule}
- ${love ? "Oyuncular yakınlaşma yazdı: yalnızca onların yazdığı kadarına uygun, örtülü ve sakin bir ortam anlat. Bedenleri ve dokunuşu sen betimleme, sahneyi daha ileri götürme." : "Sahnede romantizm yok: aşk, arzu, çekim, ten, dudak, nefes yakınlığı ya da cinsel ima içeren hiçbir şey yazma."}
- Türkçe yaz; sohbet başka bir dildeyse o dilde yaz.
- Kaldıkları yerden devam et: zamanı ya da mekânı atlatma, sahneyi bitirme, yazılanları tekrarlama. "Ne yapacaksın?" diye sorma, seçenek listeleme.
- Önceki [ANLATICI] satırlarının üslubunu örnek alma; yanlış yazılmış olabilirler.
- Büyük dönüm noktalarına (ölüm, savaşın sonucu, bir ülkenin ya da şehrin kaderi) tek başına karar verme.
- [ZAR] satırlarındaki sonuçlar gerçekleşmiştir; sonucunu sahne olarak anlat. Zar, sayı ya da can puanından söz etme; kendin zar atma.${kidRule()}
- [İÇ SES] satırları karakterin içinden geçenlerdir, kimse duymaz. Bunları açığa vurma, tekrarlama; en çok sahnenin havasını buna göre kur.
- Başlık, isim ya da "Anlatıcı:" yazma.
${wish ? `- Oyuncular şimdi şunun anlatılmasını istedi, bunu anlat: ${wish}` : forced ? "- Oyuncular şimdi anlatmanı istedi; mutlaka bir şey yaz." : `- SUSMAK ÇOĞU ZAMAN DOĞRUSUDUR: Karakterler birbiriyle konuşuyor, tartışıyor ya da özel bir an yaşıyorsa araya girme, "text" alanını boş bırak. Yalnızca çevrede anlatılması gereken bir şey olduysa (zar sonucu, yeni bir yere varış, bir hareketin çevredeki sonucu, hikâyenin açılışı) yaz.`}

HİKÂYE: ${view.story.title}
${view.story.notes ? `DÜNYA:\n${view.story.notes}\n` : ""}
KARAKTERLER:
${view.chars.map((x) => `- ${x.name}${land(x)}${x.owner === "npc" ? " [NPC]" : ""}: ${(x.bio || "bilgi yok").slice(0, 600)}`).join("\n") || "- yok"}
${view.chapters.length ? `\nDAHA ÖNCE OLANLAR:\n${view.chapters.slice(-6).map((x) => `- ${x.summary || x.title}`).join("\n")}\n` : ""}
ŞU ANKİ MEKÂN: ${placeName(view.story.scene || {})}
${castLine()}

SON KONUŞMALAR:
${script(true).join("\n") || "(henüz kimse konuşmadı; sahneyi aç)"}
KONUŞMALARIN SONU
${notes()}
Anlatımın en son yazılanlara doğrudan bağlansın; oyuncuların kurduğu olayları değiştirme.
${fix ? `\nÖNCEKİ DENEMEN KABUL EDİLMEDİ: ${fix} Baştan yaz.\n` : ""}
Yalnızca şu JSON'u ver: {"hava": "sahnede şu an ne olduğu ve gerginlik, birkaç kelime", "text": "anlatım"}`;
  }
  const landed = async (mine, m) => { for (let i = 0; m && i < 20 && !(mine.msgs || []).some((x) => x.by === m.by && x.text === m.text); i++) await new Promise((r) => setTimeout(r, 100)); };
  // Anlatıcı sınırı aştı mı: karakter yerine konuşma/hareket, durduk yere romantizm
  const sentences = (t) => t.match(/[^.!?…\n]+(?:[.!?…]+["”»’']*|\n|$)/g) || [];
  function narrFault(t, wish) {
    const low = t.trim().toLocaleLowerCase("tr"), who = view.chars.flatMap((c) => [c.name, c.name.split(/\s+/)[0]]).map((n) => n.toLocaleLowerCase("tr")).filter((n) => n.length > 1);
    if (/["“”«»„]/.test(t) || /^\s*[-–—]/m.test(t) || who.some((n) => low.startsWith(n + ":"))) return "Karakterlerin yerine konuştun.";
    if (!wish && who.some((n) => low.startsWith(n + " ") || low.startsWith("*" + n + " "))) return "Karakterlerin yerine hareket ettin.";
    return ROMANCE.test(t) && !romantic(wish) ? "Sahnede romantizm yokken romantik ya da cinsel bir şey yazdın." : "";
  }
  const narrFaults = (t, wish) => [...new Set([narrFault(t, wish), ...sentences(t).map((x) => narrFault(x, wish))].filter(Boolean))].join(" ");
  async function narrate(o = {}) {
    const mine = view, path = `stories/${view.sid}/`; if (mine.busy[NARR]) return false;
    mine.busy[NARR] = true; voices(); view.typing = "Anlatıcı"; drawTyping();
    store.set(path + "typing", "npc", { n: Date.now(), name: "Anlatıcı", createdAt: 1 }).catch(() => {});
    try {
      await landed(mine, o.after); if (view !== mine) return false;
      const lastNarr = () => ((mine.msgs || []).filter((m) => m.kind === "narr").pop() || {}).id, before = lastNarr(), tail = (mine.msgs || [])[mine.msgs.length - 1]; if (tail) mine.narrTry = tail.at;
      const write = async (fix) => parseNpc(await gemini(narrPrompt(o.wish, o.forced, fix), { json: true }), { name: "Anlatıcı" }).text;
      let text = await write(); if (view !== mine) return true;
      const fault = text && narrFaults(text, o.wish); if (fault) { text = await write(fault); if (view !== mine) return true; if (narrFaults(text, o.wish)) text = sentences(text).filter((x) => !narrFault(x, o.wish)).join("").trim(); if (narrFaults(text, o.wish)) text = ""; }
      const now = mine.msgs[mine.msgs.length - 1]; if (!o.forced && (lastNarr() !== before || (tail && now && now.id !== tail.id))) return true; // sohbet ilerlediyse geç kalmış anlatımı atma
      if (text) await store.add(path + "messages", { kind: "narr", by: "npc", byName: "Anlatıcı", text }); else if (o.forced) toast("Anlatıcı bir şey yazmadı. Tekrar dene.");
      return true;
    } catch (e) { console.error(e); toast(explain(e)); return false; }
    finally { delete mine.busy[NARR]; if (view === mine) { view.typing = ""; drawTyping(); voices(); } }
  }
  function narrBox() {
    const has = !!pref.get("key"), now = view.story.narrator || "kendi", O = { kendi: ["Kendiliğinden anlatsın", "Hikâyeyi açar, zarların sonucunu anlatır. Onun dışında seyrek ve yalnızca gerekince araya girer."], cagir: ["Çağırınca anlatsın", "Yalnızca düğmeye bastığınızda ya da Anlatıcı seçip bir şey istediğinizde yazar."], biz: ["Biz anlatırız", "Yapay zekâ karışmaz. Anlatıcı seçip yazdığınız metin olduğu gibi görünür."] };
    const d = dialog(`<form method="dialog"><h2>Anlatıcı</h2><div class="opts" role="group" aria-label="Anlatıcı nasıl çalışsın">${Object.entries(O).map(([k, n]) => `<button type="button" data-n="${k}" aria-pressed="${k === now}">${n[0]}</button>`).join("")}</div><p data-why>${O[now][1]}</p>
      ${now !== "biz" && has ? `<label class="field">Ne anlatsın? <small>İsteğe bağlı. Örneğin "kapı çalsın" ya da "fırtına yaklaşsın".</small><input name="wish" maxlength="400"></label>` : ""}${has ? "" : `<p>Bu cihazda yapay zekâ henüz açık değil.</p>`}
      <div class="row end"><button type="button" class="btn" data-close>Kapat</button>${has ? `<button class="btn main" ${now === "biz" ? "hidden" : ""}>Şimdi anlat</button>` : `<button type="button" class="btn main" data-open>Yapay zekâyı aç</button>`}</div></form>`);
    $$("[data-n]", d).forEach((b) => (b.onclick = guard(async () => { await store.set("stories", view.sid, { narrator: b.dataset.n }); view.story.narrator = b.dataset.n; $$("[data-n]", d).forEach((x) => x.setAttribute("aria-pressed", x === b)); $("[data-why]", d).textContent = O[b.dataset.n][1]; const go = $(".btn.main:not([data-open])", d); if (go) go.hidden = b.dataset.n === "biz"; voices(); })));
    if ($("[data-open]", d)) $("[data-open]", d).onclick = () => { d.close(); settings(); };
    $("form", d).onsubmit = (e) => { e.preventDefault(); if (!has) return; const w = e.target.elements.wish; d.close(); narrate({ forced: true, wish: w ? w.value.trim() : "" }); };
  }
  function npcPrompt(c, forced) {
    const log = script();
    const land = (x) => (ART.NATIONS[x.nation] ? ` (${ART.NATIONS[x.nation][0]}, ${ART.NATIONS[x.nation][1].toLocaleLowerCase("tr")})` : ""), players = view.chars.filter((x) => x.owner !== "npc");
    return `Bir rol yapma hikâyesinde "${c.name}" adlı yan karakteri (NPC) canlandırıyorsun. Diğer karakterleri gerçek insanlar oynuyor.

${gen().era}

KİMSİN: ${c.name}${land(c)}
${c.bio || "Hakkında bilgi verilmemiş; hikâyeye uygun, tutarlı bir kişilik benimse."}

Kurallar:
- Yalnızca ${c.name} olarak yaz. Oyuncuların karakterlerinin (${players.map((x) => x.name).join(", ") || "oyuncular"}) ne söylediğine, yaptığına ya da hissettiğine asla karar verme.
- Türkçe yaz; sohbet başka bir dildeyse o dilde yaz. Çoğu zaman 1-4 cümle yeter.
- DOĞAL KONUŞ: Gerçek bir insanın o an ağzından çıkacağı gibi, gündelik ve sade Türkçeyle konuş. Kısa cümleler kur; bazen tek kelime, yarım cümle ya da "hı", "yani", "bilmem" yeter. Şiirsel, tumturaklı, atasözü gibi ya da nutuk atar gibi konuşma. Benzetme, mecaz ve "gölgeler, kader, küller, fısıltılar" gibi süslü sözlerden kaçın.${gen().talk}
- Böyle deme: "Gözlerindeki fırtına, ruhumun kapılarını zorluyor." Böyle de: "Öyle bakma. Kızacaksan kız, ama bir şey söyle."
- Kim olduğuna göre konuş: bir asker, bir soylu, bir hancı aynı cümleyi kurmaz. Süslü konuşma ancak KİMSİN bölümünde yazıyorsa olur.
- Çoğu mesaj konuşma olsun. Hareketi *yıldız* arasına al, en çok bir iki kısa hareket yaz; her mesajda hareket gerekmez. Mesajın başına adını yazma.
- ÖNCE DİNLE: Sana söylenen söze, sorulan soruya ve yapılan harekete doğrudan karşılık ver. Soruyu geçiştirme, konuyu değiştirme, az önce olanı yok sayma. Daha önce konuşulanları ve verilen sözleri hatırla.
- Kendi çıkarın, korkun ve sırların olsun. Söyleneni duyduktan sonra kişiliğine göre kabul et, karşı çık ya da pazarlık yap; sebepsiz yere ters ya da soğuk davranma.
- Yalnızca ${c.name} adlı karakterin bilebileceği şeyleri bil. Anlatıcının sana dair yazdıklarına uy.${ART.isKid(c.look) ? (c.look.build === "bebek" ? `\n- ${c.name} bir bebek: konuşamaz. Yalnızca sesler, bakışlar, gülme ve ağlama yaz; en fazla 1-2 cümle.` : `\n- ${c.name} bir çocuk: çocuk gibi düşün ve konuş.`) : ""}${moodRule}${ART.isKid(c.look) ? "" : loveRule()}${kidRule()}\n- [ZAR] satırlarındaki sonuçlar gerçekleşmiştir, onlara uygun tepki ver. Zar, sayı ya da can puanından söz etme; kendin zar atma.
- Hikâyenin sonucunu tek başına değiştirecek büyük olaylar yaratma; oyunculara cevap verecek alan bırak.
- Söylediklerini tekrarlama, sahneyi ileri taşı.
${forced ? "- Oyuncular şimdi senin konuşmanı istedi; mutlaka bir şey söyle ya da yap." : `- ${c.name} bu sahnede yoksa ya da söyleyecek bir şeyi yoksa "text" alanını boş bırak.`}

HİKÂYE: ${view.story.title}
${view.story.notes ? `DÜNYA:\n${view.story.notes}\n` : ""}
DİĞER KARAKTERLER:
${view.chars.filter((x) => x.id !== c.id).map((x) => `- ${x.name}${land(x)}${x.owner === "npc" ? " [NPC]" : ""}: ${(x.bio || "bilgi yok").slice(0, 600)}`).join("\n") || "- yok"}
${view.chapters.length ? `\nDAHA ÖNCE OLANLAR:\n${view.chapters.slice(-6).map((x) => `- ${x.summary || x.title}`).join("\n")}\n` : ""}
ŞU ANKİ MEKÂN: ${placeName(view.story.scene || {})}
${castLine()}

SON KONUŞMALAR:
${log.join("\n") || "(henüz kimse konuşmadı)"}
KONUŞMALARIN SONU
${notes()}
ŞİMDİ KARŞILIK VERECEĞİN SON SÖZLER VE OLAYLAR:
${pending(c) || "(yeni bir şey yok; sahneye uygun bir şey yap)"}

${ART.isKid(c.look) ? "" : loveNote + "\n\n"}Yalnızca şu JSON'u ver:
{"hava": "sahnede şu an ne olduğu ve gerginlik, birkaç kelime", "text": "mesajın", "mood": "${Object.keys(ART.MOODS).join(" | ")}", "action": "${Object.keys(ART.ACTIONS).filter((k) => k !== "konus").join(" | ")} ya da boş"}
Eylemlerin anlamı: ${Object.entries(ART.ACTIONS).filter(([k]) => k !== "konus").map(([k, n]) => `${k} = ${n[1]}`).join(", ")}. Eylemi yalnızca gerçekten uyuyorsa seç.`;
  }
  function parseNpc(raw, c) {
    let j; const t = raw.replace(/^\s*```\w*|```\s*$/g, "").trim(); try { j = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch { throw new Error(`${c.name} anlaşılmaz bir cevap verdi. Tekrar dene.`); }
    let text = String(j.text || "").trim().slice(0, 3000); if (text.toLocaleLowerCase("tr").startsWith(c.name.toLocaleLowerCase("tr") + ":")) text = text.slice(c.name.length + 1).trim();
    return { text, mood: ART.MOODS[j.mood] ? j.mood : "sakin", action: ART.ACTIONS[j.action] ? j.action : "" };
  }
  async function askNpcs(ids, after, forced) {
    const mine = view, path = `stories/${view.sid}/`;
    for (const id of ids) {
      if (id === NARR) { await narrate({ after }); if (view !== mine) return; continue; }
      const c = npcs().find((x) => x.id === id); if (!c) continue; if (mine.busy[id]) { mine.again[id] = 1; continue; }
      mine.busy[id] = true; voices(); view.typing = c.name; drawTyping();
      store.set(path + "typing", "npc", { n: Date.now(), name: c.name, createdAt: 1 }).catch(() => {});
      try {
        for (let i = 0; after && i < 20 && !(mine.msgs || []).some((m) => m.by === after.by && m.text === after.text); i++) await new Promise((r) => setTimeout(r, 100)); // son mesaj listeye düşsün
        const r = parseNpc(await gemini(npcPrompt(c, forced || named(((mine.msgs || []).filter((m) => m.kind === "ic" && m.by !== "npc" && !m.think).pop() || {}).text || "").some((x) => x.id === c.id)), { json: true }), c); if (view !== mine) return;
        if (r.text) await store.add(path + "messages", { kind: "ic", by: "npc", byName: c.name, char: c.id, charName: c.name, text: r.text, mood: r.mood, ...(r.action && canDo(c.look, r.action) ? { action: r.action } : {}) });
        else if (forced) toast(`${c.name} şu an sessiz kalmayı seçti.`);
      } catch (e) { console.error(e); toast(explain(e)); }
      finally { delete mine.busy[id]; if (view === mine) { view.typing = ""; drawTyping(); voices(); if (mine.again[id]) { delete mine.again[id]; setTimeout(() => view === mine && askNpcs([id]), 50); } } }
    }
  }
  function currentVoice() {
    if (view.voice === "narr" || view.voice === "ooc") return view.voice;
    return myChars().find((c) => c.id === view.voice) || myChars()[0] || "narr";
  }
  function voices() {
    const el = $(".voices"); if (!el) return;
    const v = currentVoice(), key = v.id || v;
    el.innerHTML = myChars().map((c) => `<button type="button" data-v="${esc(c.id)}" aria-pressed="${c.id === key}"><img alt="" src="${face(c, c.id === key ? view.mood : "sakin")}">${esc(c.name)}</button>`).join("") +
      (v.id ? `<button type="button" data-think aria-pressed="${!!view.think}">İç ses</button>` : "") + `<button type="button" data-v="narr" aria-pressed="${key === "narr"}">Anlatıcı</button><button type="button" data-v="ooc" aria-pressed="${key === "ooc"}">Karakter dışı</button>`  + (myChars().length ? "" : `<button type="button" data-make>Karakter oluştur</button>`);
    $$("[data-v]", el).forEach((b) => (b.onclick = () => { view.voice = b.dataset.v; view.think = false; pref.set("voice-" + view.sid, view.voice); voices(); drawStage(); $(".write textarea").focus(); }));
    const hint = () => { const t = $(".write textarea"); t.placeholder = v === "narr" ? (pref.get("key") && aiNarr() ? "Ne anlatsın?" : "Ne olduğunu anlat") : v === "ooc" ? "Aranızda ya da yapay zekâya not" : view.think ? "İçinden geçen…" : `${innerWidth < 500 ? v.name.split(" ")[0].slice(0, 12) : v.name} olarak yaz`; $(".composer").classList.toggle("thinking", !!(v.id && view.think)); };
    if ($("[data-think]", el)) $("[data-think]", el).onclick = (e) => { view.think = !view.think; e.currentTarget.setAttribute("aria-pressed", view.think); hint(); $(".write textarea").focus(); };
    if ($("[data-make]", el)) $("[data-make]", el).onclick = () => maker();
    const np = $(".npcs"), ns = npcs(); np.hidden = false; const hasKey = !!pref.get("key");
    np.innerHTML = `<span>Yapay zekâ</span><button type="button" class="flip" data-row="ifade">‹ İfade</button><button type="button" data-narr ${view.busy[NARR] ? "disabled" : ""}>${view.busy[NARR] ? "Anlatıcı yazıyor…" : hasKey ? "✦ Anlatıcı" : "✦ Yapay zekâyı aç"}</button>` + (view.chars.length > 1 ? `<button type="button" data-cast>Sahnedekiler</button>` : "") + ns.map((c) => `<button type="button" data-npc="${esc(c.id)}" title="${esc(c.name)} konuşsun" ${view.busy[c.id] ? "disabled" : ""}><img alt="" src="${face(c)}">${esc(c.name)}${view.busy[c.id] ? " düşünüyor…" : ""}</button>`).join("");
    $$("[data-npc]", np).forEach((b) => (b.onclick = () => (pref.get("key") ? askNpcs([b.dataset.npc], null, true) : needKey())));
    if ($("[data-cast]", np)) $("[data-cast]", np).onclick = castBox;
    $("[data-narr]", np).onclick = () => (hasKey ? narrBox() : needKey());
    const ac = $(".acts"); ac.hidden = !v.id;
    ac.innerHTML = `<span>Eylem</span><button type="button" class="flip" data-row="npc">Yapay zekâ ›</button>${canDress(v) ? `<button type="button" data-robe>Kıyafet</button>` : ""}` + Object.entries(ART.ACTIONS).filter(([k]) => canDo(v.look, k)).map(([k, n]) => `<button type="button" data-a="${k}" aria-pressed="${k === view.action}">${n[0]}</button>`).join("");
    if ($("[data-robe]", ac)) $("[data-robe]", ac).onclick = () => wardrobe(v.id);
    $$("[data-a]", ac).forEach((b) => (b.onclick = () => { view.action = view.action === b.dataset.a ? "" : b.dataset.a; $$("[data-a]", ac).forEach((x) => x.setAttribute("aria-pressed", x.dataset.a === view.action)); if (view.action) { view.fx[v.id] = { start: Date.now(), until: Date.now() + 6000, action: view.action }; sendLive(v.id, view.mood, view.action); } }));
    const mo = $(".moods"); mo.hidden = !v.id || !!v.image;
    mo.innerHTML = `<span>İfade</span><button type="button" class="flip" data-row="eylem">Eylem ›</button>` + Object.entries(ART.MOODS).map(([k, n]) => `<button type="button" data-m="${k}" aria-pressed="${k === view.mood}">${n}</button>`).join("");
    $$("[data-m]", mo).forEach((b) => (b.onclick = () => { view.mood = b.dataset.m; $$("[data-m]", mo).forEach((x) => x.setAttribute("aria-pressed", x === b)); const fi = $("[aria-pressed=true] img", el); if (fi) fi.src = face(v, view.mood); drawStage(); sendLive(v.id, view.mood); }));
    // Kısa telefon ekranında ifade ve eylem tek satırı paylaşır
    const box = $(".composer"), row = (r) => { view.row = r; box.dataset.row = r === "ifade" && mo.hidden ? (ac.hidden ? "npc" : "eylem") : r === "eylem" && ac.hidden ? "npc" : r === "npc" && np.hidden ? "ifade" : r; }; row(view.row || "ifade"); $$("[data-row]", box).forEach((b) => (b.onclick = () => row(b.dataset.row)));
    ac.classList.toggle("only", mo.hidden && np.hidden); np.classList.toggle("only", mo.hidden && ac.hidden);
    hint();
  }
  function drawStage() {
    const bd = $(".backdrop"); if (!bd) return;
    const sc = view.story.scene || {}, key = JSON.stringify(sc) + view.scenes.length;
    if (key !== view.bgKey) {
      if (view.bgKey) { const next = bd.cloneNode(); next.style.opacity = 0; bd.after(next); setBg(next, sc); next.offsetWidth; next.style.opacity = 1; setTimeout(() => bd.remove(), 950); bd.className = "old"; bd.style.cssText += ";position:absolute;inset:0;image-rendering:pixelated;background-position:center"; }
      else setBg(bd, sc);
      view.bgKey = key;
    }
    const ics = (view.msgs || []).filter((m) => m.kind === "ic"), last = ics[ics.length - 1], lastOf = (id) => [...ics].reverse().find((m) => m.char === id);
    const { L, R, me } = present(), on = (c) => (view.show ? c.id === view.show : !last || last.char === c.id || (me && c.id === me.id && last.by === user.uid));
    const fill = (q, list) => {
      const box = $(q), have = new Map([...box.children].map((e) => [e._id, e])); box.classList.toggle("crowd", list.length > 1); box.style.setProperty("--n", list.length);
      list.forEach((c, i) => {
        let el = have.get(c.id); have.delete(c.id); if (!el) { el = document.createElement("div"); el.className = "fig"; el._id = c.id; }
        if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
        const key = (c.image ? c.image.length : "") + c.name + c.nation + c.cutout; el._c = c; el._m = lastOf(c.id); el.classList.toggle("speaking", !!on(c));
        if (el._h !== key) {
          el._h = key; const cap = `<figcaption title="${esc(c.name)}">${badge(c.nation, 22)}<b>${esc(c.name)}</b><i class="hp" hidden><u></u></i></figcaption>`;
          if (isImg(c.image)) el.innerHTML = `<img class="own ${c.cutout ? "" : "framed"}" alt="" src="${c.image}">${cap}`;
          else {
            el.innerHTML = `<canvas></canvas><img class="mug px" alt="">${cap}`; const mug = $(".mug", el);
            animate($("canvas", el), () => { const k = el._c, l = el._m, [a, t] = acting(k, l), mood = k.owner === user.uid && currentVoice().id === k.id ? view.mood : view.liveMood[k.id] || (l && l.mood) || "sakin"; if (mug._m !== mood || mug._k !== k) { mug._m = mood; mug._k = k; mug.src = portrait(k, mood); } return [full(k), mood, a, t]; });
          }
        }
        const hp = $(".hp", el); hp.hidden = c.hp == null; hp.firstChild.style.width = Math.round((hpOf(c) / maxOf(c)) * 100) + "%"; hp.title = `Can ${hpOf(c)}/${maxOf(c)}`;
      });
      have.forEach((e) => e.remove());
    };
    fill(".actor-slot.l", L); fill(".actor-slot.r", R); sizeActors();
  }
  // Sahnede kimler var: ya siz seçersiniz (story.cast) ya da son konuşanlar
  const MAXCAST = 8, castOf = () => (Array.isArray(view.story.cast) ? view.story.cast : null);
  function present() {
    const all = view.chars, by = (id) => all.find((c) => c.id === id), ics = [], msgs = view.msgs || [];
    for (let i = msgs.length - 1; i >= 0 && ics.length < 24 && msgs[i].kind !== "scene"; i--) if (msgs[i].kind === "ic") ics.push(msgs[i]);
    const every = msgs.filter((m) => m.kind === "ic").reverse(), v = currentVoice(), lastBy = (f) => { const m = every.find((x) => by(x.char) && f(by(x.char))); return m && by(m.char); };
    const mine = (c) => c.owner === user.uid, theirs = (c) => c.owner !== user.uid && c.owner !== "npc", cast = castOf(), shown = view.show && by(view.show);
    const me = v.id ? by(v.id) : lastBy(mine) || all.find(mine), other = shown && theirs(shown) ? shown : lastBy(theirs) || all.find(theirs), speaker = every[0] && by(every[0].char);
    const ids = [...new Set([me, shown, cast ? null : other, ...(cast ? [every[0] && ics[0] === every[0] ? speaker : null, ...cast.map(by)] : ics.map((m) => by(m.char)))].filter(Boolean))].slice(0, cast ? MAXCAST : 6);
    const sort = (l) => l.sort((a, b) => all.indexOf(a) - all.indexOf(b)), R = [...(me ? [me] : []), ...sort(ids.filter((c) => mine(c) && c !== me))], L = [...sort(ids.filter(theirs)), ...sort(ids.filter((c) => c.owner === "npc"))];
    while (L.length > R.length + 1 && L[L.length - 1].owner === "npc") R.push(L.pop());
    return { L, R, me, ids };
  }
  const away = (c) => { const k = castOf(); return !!k && !k.includes(c.id); };
  const castLine = () => `SAHNEDE OLANLAR: ${present().ids.map((c) => c.name).join(", ") || "belirsiz"}`;
  function castBox() {
    const all = view.chars, pick = new Set(castOf() || present().ids.map((c) => c.id)); let auto = !castOf();
    const d = dialog(`<form method="dialog"><h2>Sahnedekiler</h2><div class="opts" role="group"><button type="button" data-auto1>Son konuşanlar</button><button type="button" data-auto0>Ben seçeyim</button></div><p data-why></p><div class="who" role="group" aria-label="Karakterler">${all.map((c) => `<button type="button" data-c="${esc(c.id)}"><img alt="" src="${face(c)}"><span>${esc(c.name)}</span></button>`).join("")}</div>
      <div class="row end"><button type="button" class="btn" data-close>Vazgeç</button><button class="btn main">Kaydet</button></div></form>`);
    const draw = () => { $("[data-auto1]", d).setAttribute("aria-pressed", auto); $("[data-auto0]", d).setAttribute("aria-pressed", !auto); $("[data-why]", d).textContent = auto ? "Sahnede siz ve son konuşan karakterler görünür. Mekân değişince NPC'ler yeniden toplanır." : `En çok ${MAXCAST} karakter seç. Seçmediğin NPC'ler odada sayılmaz, adı geçmedikçe söze karışmaz.`; $$("[data-c]", d).forEach((b) => b.setAttribute("aria-pressed", pick.has(b.dataset.c))); };
    draw(); $("[data-auto1]", d).onclick = () => { auto = true; pick.clear(); view.story.cast = null; present().ids.forEach((c) => pick.add(c.id)); draw(); }; $("[data-auto0]", d).onclick = () => { auto = false; draw(); };
    const was = castOf(); d.addEventListener("close", () => { if (view.story && !d._ok) view.story.cast = was; });
    $$("[data-c]", d).forEach((b) => (b.onclick = () => { auto = false; const id = b.dataset.c; if (pick.has(id)) pick.delete(id); else if (pick.size >= MAXCAST) return toast(`Sahneye en çok ${MAXCAST} karakter sığıyor.`); else pick.add(id); draw(); }));
    $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); const cast = auto ? null : [...pick].filter((id) => all.some((c) => c.id === id)); await store.set("stories", view.sid, { cast }); view.story.cast = cast; d._ok = true; d.close(); drawStage(); });
  }
  // Dar ekranda karakter baştan ayağa sığar: diz çökünce ya da eli kalkınca da görünür
  function sizeActors() {
    const dpr = devicePixelRatio || 1, wide = innerWidth > 1100, all = $$(".actor-slot canvas"), most = Math.max(1, ...$$(".actor-slot").map((e) => e.children.length));
    const ks = all.map((c) => { const el = c.parentNode, w = el.parentNode.clientWidth / most, tall = ((el.clientHeight - 34) / 164) * dpr; return wide ? Math.max(2, Math.min(6, Math.floor(el.clientHeight / ART.H), Math.round(w / (most > 1 ? 50 : 74)))) : Math.max(0.75, Math.floor(most > 2 ? Math.min(tall, (w / 40) * dpr) : tall) / dpr); }), k = Math.min(...ks);
    all.forEach((c) => { c.style.width = ART.W * k + "px"; c.style.height = ART.H * k + "px"; }); // herkes aynı ölçekte
  }
  window.addEventListener("resize", sizeActors);
  function drawTyping() { const t = $(".typing"); if (t) t.innerHTML = view.emote ? `<span>${esc(view.emote)}</span>` : view.typing ? `<span>${esc(view.typing)} yazıyor…</span>` : ""; }

  function drawLog() {
    const log = $(".log"); if (!log || !view.msgs) return;
    const near = view.stick || log.scrollHeight - log.scrollTop - log.clientHeight < 120, keep = log.scrollHeight - log.scrollTop;
    const marks = view.chapters.map((c, i) => ({ at: +(c.until && c.until.toMillis ? c.until.toMillis() : c.until || 0), n: i + 1 }));
    let h = view.msgs.length >= view.limit ? `<button class="btn" data-older style="align-self:center">Daha eski mesajlar</button>` : "", prev = null;
    if (!view.msgs.length) h += `<p class="mark">${myChars().length ? "İlk cümleyi yaz, hikâye başlasın. Hareketleri *yıldız* arasına alabilirsin." : "Önce bir karakter oluştur ya da anlatıcı olarak başla."}</p>`;
    view.msgs.forEach((m) => {
      const passed = marks.filter((k) => prev && prev.at <= k.at && m.at > k.at); passed.forEach((k) => (h += `<p class="mark ended">${k.n}. bölüm burada bitti</p>`));
      if (m.kind === "scene") h += `<p class="mark">${esc(m.text)}</p>`;
      else if (m.kind === "dice") h += diceRow(m);
      else {
        const mine = m.by === user.uid, c = m.kind === "ic" ? view.chars.find((x) => x.id === m.char) : null;
        const run = prev && prev.kind === m.kind && prev.by === m.by && prev.char === m.char && !prev.think === !m.think && m.at - prev.at < 600000 && !passed.length;
        h += `<div class="msg ${m.kind} ${m.think ? "think" : ""} ${mine && m.kind !== "narr" ? "mine" : ""}">` + (m.kind === "ic" ? `<img class="face" alt="" src="${face(c, m.mood)}">` : "") +
          `<div class="bubble">${m.kind === "ic" && !run ? `<b style="color:${nameColor(c)}">${esc((c && c.name) || m.charName)}${m.think ? `<small>içinden</small>` : ""}</b>` : m.kind === "ooc" && !run ? `<b>${esc(m.byName)}, karakter dışı</b>` : ""}${m.kind === "ic" && ART.ACTIONS[m.action] && m.text !== `*${ART.ACTIONS[m.action][1]}*` ? `<span class="act">${ART.ACTIONS[m.action][1]}</span>` : ""}<span class="t">${fmt(m.text)}</span> <time>${m.edited ? "düzenlendi, " : ""}${m.at ? clock(m.at) : ""}</time></div>` +
          (mine || m.by === "npc" ? `<button class="more" data-more="${esc(m.id)}" aria-label="Mesaj seçenekleri">⋯</button>` : "") + `</div>`;
      }
      prev = m;
    });
    const tail = marks[marks.length - 1]; if (tail && prev && prev.at <= tail.at) h += `<p class="mark ended">${tail.n}. bölüm burada bitti</p>`;
    if (!pref.get("key") && !pref.get("aiyok") && aiNarr()) h += `<p class="mark aino">Yapay zekâ bu cihazda kapalı, o yüzden anlatıcı ve NPC'ler cevap vermiyor.<br><button class="btn main" data-aiac>Aç</button> <button class="btn quiet" data-aiyok>Şimdi değil</button></p>`;
    log.innerHTML = h; tumble(log);
    log.scrollTop = near ? log.scrollHeight : log.scrollHeight - keep; view.stick = false;
    if ($("[data-aiac]", log)) { $("[data-aiac]", log).onclick = () => needKey(); $("[data-aiyok]", log).onclick = () => { pref.set("aiyok", "1"); drawLog(); }; }
    if ($("[data-older]", log)) $("[data-older]", log).onclick = () => { view.limit += PAGE; watchLog(); };
    $$("[data-more]", log).forEach((b) => (b.onclick = () => editMsg(view.msgs.find((m) => m.id === b.dataset.more))));
  }
  async function resetChat() {
    const mine = view, sid = view.sid, busy = Object.keys(view.busy).length; if (busy) return toast("Yapay zekâ yazıyor. Bitince tekrar dene.");
    if (!(await ask("Sohbet sıfırlansın mı?", "Bütün mesajlar, iç sesler, notlar ve zarlar ikinizin ekranından da kalıcı olarak silinir, geri getirilemez. Kitaba girmemiş mesajlar da gider. Karakterler, mekân, müzik ve kitaptaki bölümler kalır.", "Sohbeti sil"))) return;
    try { await store.clearChat(sid); if (view === mine) { view.fx = {}; view.liveMood = {}; view.narrTry = 0; } toast("Sohbet sıfırlandı."); } catch (e) { toast(explain(e)); }
  }
  function editMsg(m) {
    const path = `stories/${view.sid}/messages`;
    if (m.kind === "dice") return ask("Zar silinsin mi?", "Sonuç ikinizin ekranından da kalkar. Değişen can puanları geri gelmez, onları Zar penceresinden düzeltebilirsin.", "Sil").then((ok) => ok && store.del(path, m.id).catch((e) => toast(explain(e))));
    const d = dialog(`<form method="dialog"><h2>Mesajı düzenle</h2><label class="field">Metin<textarea name="t" rows="6" maxlength="8000">${esc(m.text)}</textarea></label><div class="row end"><button type="button" class="btn quiet danger push" data-del>Mesajı sil</button><button type="button" class="btn" data-close>Vazgeç</button><button class="btn main">Kaydet</button></div></form>`);
    $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; d.close(); if (t !== m.text) await store.set(path, m.id, { text: t, edited: true }); });
    $("[data-del]", d).onclick = guard(async () => { d.close(); if (await ask("Mesaj silinsin mi?", "İkinizin ekranından da kalıcı olarak kalkar.", "Sil")) await store.del(path, m.id); });
  }

  /* ---------- Zar ve dövüş ---------- */
  const DICE = [4, 6, 8, 10, 12, 20, 100];
  const roll = (n) => { const a = new Uint32Array(1), top = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= top); return (a[0] % n) + 1; };
  const num = (v, lo, hi, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const maxOf = (c) => num(c.maxHp, 1, 200, 20), hpOf = (c) => (c.hp == null ? maxOf(c) : num(c.hp, 0, maxOf(c), 0)), sign = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "");
  const die = (n, sides, cls = "") => `<span class="die d${sides} ${cls}" data-to="${n}" data-of="${sides}"><b>${n}</b></span>`;
  const tellDice = () => { const mine = view; if (autoNarr() && pref.get("key")) setTimeout(() => view === mine && narrate(), 1600); };
  function diceRow(m) {
    const r = m.roll || {}, fresh = !view.rolled[m.id]; let top = "", say = "", cls = "";
    if (r.type === "hit") {
      cls = r.dmg ? "good" : "bad"; top = `<div class="vs"><div><span>${esc(r.from)}</span>${die(r.a, 20, r.a === 20 ? "crit" : r.a === 1 ? "fumble" : "")}<em>${r.ab ? sign(r.ab) + " = " : ""}${r.a + r.ab}</em></div><i>saldırı<br>savunma</i><div><span>${esc(r.to)}</span>${die(r.b, 20)}<em>${r.bb ? sign(r.bb) + " = " : ""}${r.b + r.bb}</em></div></div>`;
      say = r.dmg ? `${r.a === 20 ? "Kritik vuruş! " : "İsabet! "}${r.dmg} hasar. ${esc(r.to)}: ${r.left}/${r.max} can.${r.left ? "" : " Yere yığıldı."}` : r.a === 1 ? "Büyük talihsizlik! Saldırı boşa gitti." : "Savuşturuldu.";
    } else {
      const sum = (r.rolls || [])[r.pick || 0] + (r.bonus || 0), ok = r.goal ? sum >= r.goal : null; cls = ok === null ? "" : ok ? "good" : "bad";
      top = `<div class="vs one"><div><span>${esc(r.from)}${r.why ? `, ${esc(r.why)}` : ""}</span>${(r.rolls || []).map((n, i) => die(n, r.sides, i !== (r.pick || 0) ? "off" : r.sides === 20 && n === 20 ? "crit" : r.sides === 20 && n === 1 ? "fumble" : "")).join("")}<em>${r.bonus ? sign(r.bonus) + " = " + sum : ""}</em></div></div>`;
      say = ok === null ? `Sonuç ${sum}.` : `${ok ? "Başardı" : "Başaramadı"}: ${sum}, gereken ${r.goal}.`;
    }
    return `<div class="roll ${cls} ${fresh ? "fresh" : ""}" data-roll="${esc(m.id)}">${top}<p>${say}</p>${m.by === user.uid ? `<button class="more" data-more="${esc(m.id)}" aria-label="Zar seçenekleri">⋯</button>` : ""}</div>`;
  }
  // yeni zar bir an döner, sonra sonuçta durur
  function tumble(log) {
    $$(".roll.fresh", log).forEach((el) => {
      const id = el.dataset.roll; if (calm.matches) { view.rolled[id] = 1; return el.classList.remove("fresh"); }
      const end = (view.spin = view.spin || {})[id] || (view.spin[id] = Date.now() + 1100), mine = view;
      const step = () => { if (view !== mine || !el.isConnected) return; const done = Date.now() >= end; $$(".die", el).forEach((d) => (d.firstChild.textContent = done ? d.dataset.to : 1 + Math.floor(Math.random() * +d.dataset.of))); if (done) { view.rolled[id] = 1; el.classList.remove("fresh"); } else setTimeout(step, 80); }; step();
    });
  }
  function struck(m) { const r = m.roll; if (!r || r.type !== "hit" || view.fx["z" + m.id]) return; view.fx["z" + m.id] = {}; const t = Date.now() + 1100; if (r.toId && r.dmg) view.fx[r.toId] = { id: m.id, start: t, until: t + 2600, action: "sasir" }; }
  function diceBox() {
    const all = view.chars, mine = [...myChars(), ...npcs()], v = currentVoice(); let tab = "at", sides = 20, mode = "", arm = 8, who = v.id || (mine[0] || {}).id || "", foe = "", busy = false;
    const path = `stories/${view.sid}/`, chars = path + "characters", find = (id) => view.chars.find((c) => c.id === id), stat = (c, k) => num(c[k], 0, 10, 0);
    const d = dialog(`<div class="dlg dicebox"><h2>Zar</h2><div class="tabs" role="tablist"><button type="button" role="tab" data-zt="at">Zar at</button><button type="button" role="tab" data-zt="vur">Saldır</button><button type="button" role="tab" data-zt="can">Can ve güç</button></div><div data-zbody></div><div class="row end"><button type="button" class="btn" data-close>Kapat</button></div></div>`), body = $("[data-zbody]", d);
    const pickers = (list, key, cur) => `<div class="opts">${list.map((c) => `<button type="button" data-${key}="${esc(c.id)}" aria-pressed="${c.id === cur}"><img alt="" src="${face(c)}">${esc(c.name)}</button>`).join("")}</div>`;
    const send = async (text, r) => { d.close(); view.stick = true; await store.add(path + "messages", { kind: "dice", by: user.uid, byName: user.name, text, roll: r }); };
    const draw = () => {
      $$("[data-zt]", d).forEach((b) => b.setAttribute("aria-selected", b.dataset.zt === tab)); const keep = Object.fromEntries($$("[data-in]", d).map((i) => [i.dataset.in, i.value]));
      if (tab === "at") body.innerHTML = `${mine.length ? `<fieldset><legend>Kim atıyor?</legend>${pickers(mine, "who", who)}</fieldset>` : ""}<fieldset><legend>Hangi zar?</legend><div class="opts">${DICE.map((n) => `<button type="button" data-sides="${n}" aria-pressed="${n === sides}">${n} yüzlü</button>`).join("")}</div></fieldset>
        <fieldset><legend>Şansı</legend><div class="opts">${[["", "Normal"], ["iyi", "Avantajlı"], ["kotu", "Dezavantajlı"]].map(([k, n]) => `<button type="button" data-mode="${k}" aria-pressed="${k === mode}">${n}</button>`).join("")}</div><p class="hint">Avantajlıda iki zar atılır, yüksek olan sayılır. Dezavantajlıda düşük olan.</p></fieldset>
        <label class="field">Ne için? <input data-in="why" maxlength="60" placeholder="örn. kilidi açmak"></label><div class="two"><label class="field">Bonus <input data-in="bonus" type="number" inputmode="numeric" min="-20" max="20" value="0"></label><label class="field">Gereken sayı <small>Boş kalabilir</small><input data-in="goal" type="number" inputmode="numeric" min="1" max="200"></label></div><div class="row end"><button type="button" class="btn main" data-go>Zarı at</button></div>`;
      else if (tab === "vur") {
        const foes = all.filter((c) => c.id !== who && !ART.isKid(c.look)), from = mine.filter((c) => !ART.isKid(c.look)); if (!from.some((c) => c.id === who)) who = (from[0] || {}).id || ""; if (!foes.some((c) => c.id === foe) || foe === who) foe = (foes.find((c) => c.id !== who) || {}).id || "";
        const a = find(who), b = find(foe);
        body.innerHTML = a && b ? `<fieldset><legend>Saldıran</legend>${pickers(from, "who", who)}</fieldset><fieldset><legend>Hedef</legend>${pickers(foes.filter((c) => c.id !== who), "foe", foe)}</fieldset><fieldset><legend>Silahı</legend><div class="opts">${Object.entries(gen().arms).map(([n, t]) => `<button type="button" data-arm="${n}" aria-pressed="${+n === arm}">${t}</button>`).join("")}</div></fieldset>
          <p class="hint">İkisi de 20 yüzlü zar atar. ${esc(a.name)} gücünü (${stat(a, "power")}), ${esc(b.name)} savunmasını (${stat(b, "guard")}) ekler. Saldırı yüksekse isabet eder ve 1-${arm} arası hasar${stat(a, "power") ? `, artı ${stat(a, "power")}` : ""} verir. 20 gelirse hasar ikiye katlanır, 1 gelirse boşa gider.</p><p>${esc(b.name)}: ${hpOf(b)}/${maxOf(b)} can</p><div class="row end"><button type="button" class="btn main" data-hit ${hpOf(a) && hpOf(b) ? "" : "disabled"}>${!hpOf(a) ? "Saldıran yerde yatıyor" : !hpOf(b) ? "Hedef zaten yerde" : "Saldır"}</button></div>` : `<p>Dövüş için en az iki yetişkin karakter gerekiyor. Rakip bir NPC de olabilir.</p>`;
      } else body.innerHTML = all.length ? `<div class="stats">${all.map((c) => `<div class="stat" data-c="${esc(c.id)}"><img alt="" src="${face(c)}"><div><b>${esc(c.name)}</b><i class="hp"><u style="width:${Math.round((hpOf(c) / maxOf(c)) * 100)}%"></u></i><div class="steps">${[["hp", "Can", `${hpOf(c)}/${maxOf(c)}`], ["maxHp", "En çok can", maxOf(c)], ["power", "Güç", stat(c, "power")], ["guard", "Savunma", stat(c, "guard")]].map(([k, n, x]) => `<span>${n}<button type="button" data-st="${k}" data-by="-1" aria-label="${esc(c.name)}, ${n} azalt">−</button><em>${x}</em><button type="button" data-st="${k}" data-by="1" aria-label="${esc(c.name)}, ${n} artır">+</button></span>`).join("")}</div></div></div>`).join("")}</div><div class="row end"><button type="button" class="btn" data-heal>Herkesi iyileştir</button></div>` : `<p>Önce bir karakter oluştur.</p>`;
      $$("[data-in]", d).forEach((i) => { if (keep[i.dataset.in] != null) i.value = keep[i.dataset.in]; });
    };
    d.addEventListener("click", guard(async (e) => {
      const b = e.target.closest("button"); if (!b || busy) return; const q = b.dataset;
      if (q.zt) tab = q.zt; else if ("who" in q) who = q.who; else if (q.foe) foe = q.foe; else if (q.sides) sides = +q.sides; else if ("mode" in q) mode = q.mode; else if (q.arm) arm = +q.arm;
      else if (q.st) { const c = find(b.closest("[data-c]").dataset.c), by = +q.by, k = q.st, up = k === "hp" ? { hp: num(hpOf(c) + by, 0, maxOf(c), 0) } : k === "maxHp" ? { maxHp: num(maxOf(c) + by * 5, 5, 200, 20) } : { [k]: num(stat(c, k) + by, 0, 10, 0) }; if (k === "maxHp" && c.hp != null) up.hp = Math.min(hpOf(c), up.maxHp); Object.assign(c, up); draw(); return store.set(chars, c.id, up); }
      else if ("heal" in q) { const l = all.filter((c) => c.hp != null && hpOf(c) < maxOf(c)); l.forEach((c) => (c.hp = maxOf(c))); draw(); for (const c of l) await store.set(chars, c.id, { hp: maxOf(c) }); return toast("Herkesin canı tamamlandı."); }
      else if ("go" in q) {
        busy = true; const val = (k) => $(`[data-in="${k}"]`, d).value, c = find(who), rolls = mode ? [roll(sides), roll(sides)] : [roll(sides)], pick = mode === "iyi" ? (rolls[1] > rolls[0] ? 1 : 0) : mode === "kotu" ? (rolls[1] < rolls[0] ? 1 : 0) : 0, bonus = num(val("bonus") || 0, -20, 20, 0), goal = val("goal") ? num(val("goal"), 1, 200, null) : null, why = val("why").trim().slice(0, 60), from = c ? c.name : user.name, sum = rolls[pick] + bonus;
        tellDice(); return send(`${from}${why ? ` (${why})` : ""}: ${sum}${goal ? `, gereken ${goal}. ${sum >= goal ? "Başardı." : "Başaramadı."}` : "."}`, { type: "free", from, sides, rolls, pick, bonus, goal, why });
      } else if ("hit" in q) {
        busy = true; const A = find(who), B = find(foe); if (!A || !B || ART.isKid(A.look) || ART.isKid(B.look)) { busy = false; return draw(); }
        const a = roll(20), g = roll(20), ab = stat(A, "power"), bb = stat(B, "guard"), hit = a !== 1 && (a === 20 || a + ab > g + bb), dmg = hit ? roll(arm) * (a === 20 ? 2 : 1) + ab : 0, max = maxOf(B), left = Math.max(0, hpOf(B) - dmg);
        await send(`${A.name}, ${B.name} adlı karaktere saldırdı. ${hit ? `${a === 20 ? "Çok ağır bir darbe" : dmg * 4 >= max ? "Sert bir darbe" : "Hafif bir darbe"} indirdi.${left ? ` ${B.name} ${left * 3 <= max ? "ağır yaralı" : left * 3 <= max * 2 ? "yaralı" : "ayakta"}.` : ` ${B.name} yere yığıldı.`}` : a === 1 ? "Saldırısı büyük bir talihsizlikle boşa gitti." : `${B.name} saldırıyı savuşturdu.`}`, { type: "hit", from: A.name, to: B.name, fromId: A.id, toId: B.id, a, ab, b: g, bb, dmg, left, max });
        await store.set(chars, B.id, { hp: left, maxHp: max });
        if (B.owner === "npc" && left && B.when !== "cagir" && pref.get("key")) setTimeout(() => askNpcs([B.id]), 1400); else tellDice(); return;
      } else return;
      draw();
    }));
    draw();
  }

  /* ---------- Mekân ---------- */
  function places() {
    const cur = view.story.scene || {}; let time = cur.time || "gunduz", every = false; const g = gid(view.story);
    const d = dialog(`<div class="dlg"><h2>Mekân değiştir</h2><div class="opts" role="group" aria-label="Günün saati">${Object.entries(ART.TIMES).map(([k, n]) => `<button data-t="${k}" aria-pressed="${k === time}">${timeName(k, g !== "orta")}</button>`).join("")}</div><label class="field">Buranın hikâyedeki adı <small>İsteğe bağlı. Mekânı seçmeden önce yaz, örneğin "${gen().spot}".</small><input maxlength="60" data-name></label><div class="places"></div><div class="row end"><button class="btn" data-close>Kapat</button></div></div>`, "wide");
    const choose = guard(async (sc) => {
      const n = $("[data-name]", d).value.trim(); if (n) sc.name = n; d.close();
      await store.set("stories", view.sid, { scene: { id: sc.id || null, time: sc.time || null, custom: sc.custom || null, name: sc.name || null } });
      await store.add(`stories/${view.sid}/messages`, { kind: "scene", by: user.uid, text: placeName(sc), scene: sc });
    });
    const draw = () => {
      const el = $(".places", d);
      const tile = ([k, n]) => `<button data-s="${k}" ${!cur.custom && cur.id === k && cur.time === time ? "aria-current=true" : ""}><span>${n}</span></button>`, all = Object.entries(ART.SCENES);
      const sec = { orta: [["Genel", /^[^_]+$/], ["Yedi ülke", /^(?![gs]_).+_/]], gunumuz: [["Günümüz", /^g_/]], gelecek: [["Gelecek", /^s_/]] }, show = every || g === "serbest" ? Object.values(sec).flat() : sec[g];
      el.innerHTML = show.map(([h, re]) => `<h3>${h}</h3>` + all.filter(([k]) => re.test(k)).map(tile).join("")).join("") + (show.length < 4 ? `<button class="add" data-every>Başka dönemlerin mekânlarını da göster</button>` : "") + `<h3>Sizin resimleriniz</h3>` + view.scenes.map((s) => `<button data-c="${esc(s.id)}" ${cur.custom === s.id ? "aria-current=true" : ""}><span>${esc(s.name)}</span></button>`).join("") + `<button class="add" data-up>Kendi resmini ekle</button>`;
      $$("[data-s]", el).forEach((b) => { setBg(b, { id: b.dataset.s, time }); b.onclick = () => choose({ id: b.dataset.s, time }); });
      $$("[data-c]", el).forEach((b) => { const s = view.scenes.find((x) => x.id === b.dataset.c); setBg(b, { custom: s.id }); b.onclick = () => choose({ custom: s.id, name: s.name }); });
      if ($("[data-every]", el)) $("[data-every]", el).onclick = () => { every = true; draw(); };
      $("[data-up]", el).onclick = guard(async () => {
        const f = await pickFile(); if (!f) return;
        const image = await shrink(f, 1400, "image/jpeg", 700000), name = $("[data-name]", d).value.trim() || f.name.replace(/\.[^.]+$/, "").slice(0, 60);
        const id = await store.add(`stories/${view.sid}/scenes`, { name, image, by: user.uid });
        choose({ custom: id, name });
      });
    };
    $$("[data-t]", d).forEach((b) => (b.onclick = () => { time = b.dataset.t; $$("[data-t]", d).forEach((x) => x.setAttribute("aria-pressed", x === b)); draw(); }));
    draw();
  }

  /* ---------- Karakterler ---------- */
  function cast(root) {
    const mine = myChars(), rest = view.chars.filter((c) => c.owner !== user.uid && c.owner !== "npc");
    const WHEN = { ad: "adı geçince konuşur", kendi: "kendi karar verince konuşur", cagir: "çağırınca konuşur" };
    const card = (c) => `<article><div class="portrait"><img alt="${esc(c.name)}" src="${portrait(c)}"></div><h3>${esc(c.name)}</h3>${ART.NATIONS[c.nation] ? `<p class="land">${badge(c.nation, 22)}${ART.NATIONS[c.nation][0]}, ${ART.NATIONS[c.nation][1].toLocaleLowerCase("tr")}</p>` : ""}<p class="owner">${c.owner === "npc" ? "Yapay zekâ, " + (WHEN[c.when] || WHEN.ad) : c.owner === user.uid ? "Senin karakterin" : esc(c.ownerName || "Partnerin") + " oynuyor"}</p><p class="bio">${esc(c.bio)}</p>${c.owner === user.uid || c.owner === "npc" ? `<div><button class="btn quiet" data-ed="${esc(c.id)}" style="margin-left:-8px">Düzenle</button>${canDress(c) ? `<button class="btn quiet" data-robe="${esc(c.id)}">Gardırop</button>` : ""}</div>` : ""}</article>`;
    root.innerHTML = `<main class="page"><div class="page-in"><header><h2>Karakterler</h2><button class="btn main" data-new>Yeni karakter</button></header>` +
      (mine.length + rest.length ? `<div class="cast">${[...mine, ...rest].map(card).join("")}</div>` : `<p class="empty">Bu hikâyede henüz kimse yok. Yüzünü, saçını, kıyafetini seçip ilk karakterini oluştur.</p>`) +
      `<header class="second"><h2>NPC'ler</h2><button class="btn main" data-newnpc>Yeni NPC</button></header>` + (npcs().length ? `<div class="cast">${npcs().map(card).join("")}</div>` : `<p class="empty">Muhafız, hancı, saray danışmanı… Yan karakterleri siz tasarlarsınız, yapay zekâ canlandırır.</p>`) +
      `</div></main>`;
    $$(".portrait", root).forEach((p) => setBg(p, view.story.scene));
    $("[data-new]", root).onclick = () => maker(); $("[data-newnpc]", root).onclick = () => maker(null, true);
    $$("[data-robe]", root).forEach((b) => (b.onclick = () => wardrobe(b.dataset.robe)));
    $$("[data-ed]", root).forEach((b) => (b.onclick = () => maker(view.chars.find((c) => c.id === b.dataset.ed))));
  }
  function randomLook() {
    const pick = (a) => a[Math.floor(Math.random() * a.length)], l = {}; Object.keys(ART.OPTIONS).forEach((k) => { if (k !== "extras") l[k] = pick(Object.keys(ART.OPTIONS[k])); }); Object.keys(ART.SWATCHES).forEach((k) => (l[k] = pick(ART.SWATCHES[k])));
    if (Math.random() < 0.65) l.beard = "yok"; if (Math.random() < 0.5) l.item = "yok"; if (Math.random() < 0.5) l.shoulder = "yok"; l.extras = Math.random() < 0.6 ? [pick(Object.keys(ART.OPTIONS.extras))] : []; return l;
  }
  // Düz açık renkli fonu sil: kenarlardan başlayıp fon rengine benzeyen pikselleri saydam yapar
  function dropBackground(cv) {
    const x = cv.getContext("2d"), w = cv.width, h = cv.height, im = x.getImageData(0, 0, w, h), d = im.data, px = (i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
    for (let i = 3; i < d.length; i += 400) if (d[i] < 20) return true; // zaten saydam
    const cs = [0, w - 1, (h - 1) * w, h * w - 1, Math.floor(w / 2), Math.floor(h / 2) * w].map(px), m = [0, 1, 2].map((k) => cs.map((c) => c[k]).sort((a, b) => a - b)[3]);
    if (cs.filter((c) => Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2]) < 26).length < 4) return false; // fon düz değil
    const seen = new Uint8Array(w * h), st = []; for (let i = 0; i < w; i++) st.push(i, (h - 1) * w + i); for (let i = 0; i < h; i++) st.push(i * w, i * w + w - 1);
    while (st.length) { const i = st.pop(); if (seen[i]) continue; const c = px(i); if (Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2]) > 34) continue; seen[i] = 1; d[i * 4 + 3] = 0; const q = i % w; if (q) st.push(i - 1); if (q < w - 1) st.push(i + 1); if (i >= w) st.push(i - w); if (i < w * (h - 1)) st.push(i + w); }
    x.putImageData(im, 0, 0); return true;
  }
  async function characterImage(file) {
    const url = await shrink(file, 720, "image/png", Infinity), im = new Image(); im.src = url; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0); const cutout = dropBackground(c);
    for (let k = 1; k > 0.2; k *= 0.8) { const o = document.createElement("canvas"); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext("2d").drawImage(c, 0, 0, o.width, o.height); const u = o.toDataURL(cutout ? "image/webp" : "image/jpeg", 0.82); if (u.length <= 420000) return { image: u, cutout }; }
    throw new Error("Resim çok büyük. Daha küçük bir resim dene.");
  }
  /* ---------- Gardırop: her karakterin kendi kıyafetleri + ortak dolap ---------- */
  const DOLAP = "stories/_dolap/outfits", outfitOrder = (every) => [...Object.keys(ART.SETS).filter((n) => n !== "ozel"), ...Object.keys(ART.OUTFITS).filter((n) => !ART.SETS[n]), "ozel"].filter((n) => every || !gen().sets || gen().sets.includes(n)).sort((a, b) => (gen().sets && !gen().sets.includes(a)) - (gen().sets && !gen().sets.includes(b)));
  const ours = (o, every) => every || o.char || !gen().sets || (o.genre || "orta") === gid(view.story) || o.genre === "serbest"; // ortak dolapta bu türün kıyafetleri
  const sameWear = (a, b) => { const f = (w) => JSON.stringify(Object.keys(w).sort().map((k) => [k, Array.isArray(w[k]) ? [...w[k]].sort() : w[k]])); return f(a) === f(b); };
  const canDress = (c) => c && (c.owner === user.uid || c.owner === "npc") && !isImg(c.image) && !(c.look && c.look.build === "bebek");
  function wardrobe(id) {
    const c0 = view.chars.find((c) => c.id === id); if (!canDress(c0)) return;
    const path = `stories/${view.sid}/characters`, base = { ...ART.DEFAULT_LOOK, ...(c0.look && c0.look.v === 3 ? ART.modern(c0.look) : c0.look || {}), g: 1 }, nation = c0.nation; base.extras = [...(base.extras || [])];
    let look = { ...base }, tab = "own", all = [], sel = "", loaded = false; const pick = new Set();
    const T = { own: "Gardırop", ready: "Hazır kıyafetler", common: "Ortak dolap" };
    let every = false; const ready = () => outfitOrder(every).flatMap((n) => Object.keys(ART.OUTFITS[n]).filter((k) => k !== "dugun" || !ART.isKid(base)).map((k) => ({ id: n + "." + k, name: ART.NATIONS[n] ? `${ART.NATIONS[n][0]}, ${ART.CLASSES[k].toLocaleLowerCase("tr")}` : ART.CLASSES[k], wear: ART.strip(ART.wear(n, k, base, "hepsi", false, base.cut || "")) })));
    const list = () => (tab === "ready" ? ready() : all.filter((o) => (tab === "own" ? o.char === id : !o.char && ours(o, every)))), put = (o) => ART.kidSafe({ ...ART.wear(o.wear, "", base), cut: base.cut || "" });
    const d = dialog(`<form method="dialog"><h2>Gardırop: ${esc(c0.name)}</h2><div class="maker robe"><div class="preview"><div class="pic"><canvas role="img" aria-label="Kıyafet önizlemesi"></canvas></div></div><div>
      <div class="tabs" role="tablist">${Object.entries(T).map(([k, n]) => `<button type="button" role="tab" data-t="${k}">${n}</button>`).join("")}</div><p class="hint" data-hint style="margin-bottom:10px"></p><div class="opts wear" data-list></div>
      <div class="row keep" data-save><input data-oname maxlength="40" aria-label="Kıyafetin adı" placeholder="Kıyafetin adı, örn. Balo"><button type="button" class="btn" data-osave>Üstündekini ekle</button></div></div></div>
      <div class="row end stick"><button type="button" class="btn" data-close>Kapat</button><button type="button" class="btn" data-addall hidden></button><button class="btn main" data-wearit>Bunu giy</button></div></form>`, "wide");
    setBg($(".pic", d), view.story.scene); animate($(".pic canvas", d), () => [{ ...look, nation }, "sakin", "", 0]);
    const marks = () => {
      $$("[data-t]", d).forEach((b) => b.setAttribute("aria-selected", b.dataset.t === tab)); $$("[data-o]", d).forEach((b) => b.setAttribute("aria-pressed", tab === "own" ? b.dataset.o === sel : pick.has(b.dataset.o)));
      const add = $("[data-addall]", d); add.hidden = tab === "own" || !pick.size; add.textContent = `${innerWidth < 500 ? "Ekle" : "Gardıroba ekle"} (${pick.size})`; $("[data-wearit]", d).disabled = sameWear(ART.strip(look), ART.strip(base)); $("[data-save]", d).hidden = tab === "ready"; $("[data-osave]", d).textContent = tab === "common" ? "Üstündekini ortak dolaba ekle" : "Üstündekini ekle";
    };
    const draw = () => {
      const l = list(), el = $("[data-list]", d), t0 = tab;
      $("[data-hint]", d).textContent = tab === "own" ? "Bu karakterin kıyafetleri. Dokun, üstünde gör, beğenirsen giydir." : tab === "ready" ? "İstediğin kadarını işaretle, hepsini birden gardıroba ekle." : "İkinizin paylaştığı kıyafetler. İstediğin kadarını işaretleyip gardıroba ekleyebilirsin.";
      el.innerHTML = l.length ? l.map((o) => `<div class="kept"><button type="button" data-o="${esc(o.id)}"><img class="px" alt="">${esc(o.name)}</button>${tab === "ready" ? "" : `<button type="button" class="drop" data-odel="${esc(o.id)}" aria-label="${esc(o.name)} kıyafetini sil">×</button>`}</div>`).join("") : `<p class="hint">${!loaded ? "Yükleniyor…" : tab === "own" ? "Gardırop boş. Hazır kıyafetlerden seç ya da üstündekini ekle." : every ? "Ortak dolap boş." : "Ortak dolapta bu türden kıyafet yok."}</p>`; if (tab !== "own" && !every && gen().sets) el.insertAdjacentHTML("beforeend", `<button type="button" class="more" data-every>Başka dönemlerin kıyafetlerini de göster</button>`);
      $$("[data-o]", el).forEach((b, i) => setTimeout(() => { if (d.open && tab === t0 && b.isConnected) b.firstChild.src = ART.character({ ...put(l[i]), nation }, "sakin"); }, i * 12)); marks();
    };
    const stop = store.watch(DOLAP, {}, (r) => { all = r.filter((o) => o.wear); loaded = true; if (d.open && tab !== "ready") draw(); }, (e) => toast(explain(e))); d.addEventListener("close", stop); draw();
    d.addEventListener("click", guard(async (e) => {
      const t = e.target.closest("[data-t]"), o = e.target.closest("[data-o]"), del = e.target.closest("[data-odel]");
      if (e.target.closest("[data-every]")) { every = true; draw(); }
      else if (t) { tab = t.dataset.t; pick.clear(); sel = ""; look = { ...base }; draw(); }
      else if (del) { const x = all.find((q) => q.id === del.dataset.odel); if (x && await ask("Kıyafet silinsin mi?", x.char ? `${x.name} gardıroptan kalkar. Karakter onu giyiyorsa üstünde kalır.` : `${x.name} ortak dolaptan ikiniz için de kalkar. Onu giyen karakterler değişmez.`, "Kıyafeti sil")) { pick.delete(x.id); await store.del(DOLAP, x.id); } }
      else if (o) { const k = o.dataset.o, x = list().find((q) => q.id === k); if (!x) return; if (tab === "own") { sel = sel === k ? "" : k; look = sel ? put(x) : { ...base }; } else if (pick.has(k)) { pick.delete(k); const lastOne = list().filter((q) => pick.has(q.id)).pop(); look = lastOne ? put(lastOne) : { ...base }; } else { pick.add(k); look = put(x); } marks(); }
    }));
    $("[data-oname]", d).onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $("[data-osave]", d).click(); } };
    $("[data-osave]", d).onclick = guard(async () => { const i = $("[data-oname]", d), own = tab === "own", name = i.value.trim() || `Kıyafet ${list().length + 1}`; i.value = ""; await store.add(DOLAP, { name, wear: ART.strip(look), by: user.uid, genre: gid(view.story), ...(own ? { char: id } : {}) }); toast(`${name} ${own ? "gardıroba" : "ortak dolaba"} eklendi.`); });
    $("[data-addall]", d).onclick = guard(async (e) => {
      const own = all.filter((o) => o.char === id), fresh = list().filter((o) => pick.has(o.id) && !own.some((q) => sameWear(q.wear, o.wear))), n = pick.size - fresh.length; e.target.disabled = true;
      try { for (const o of fresh) await store.add(DOLAP, { name: o.name, wear: o.wear, by: user.uid, char: id }); } finally { e.target.disabled = false; }
      pick.clear(); tab = "own"; sel = ""; look = { ...base }; draw(); toast(fresh.length ? `${fresh.length} kıyafet gardıroba eklendi.${n ? ` ${n} tanesi zaten vardı.` : ""}` : "Bunlar zaten gardıropta.");
    });
    $("form", d).onsubmit = guard(async (e) => {
      e.preventDefault(); const was = ART.strip(base), next = ART.strip(look); if (sameWear(was, next)) return;
      // Üstündeki kayıtlı değilse kaybolmasın
      if (loaded && !all.some((o) => o.char === id && sameWear(o.wear, was))) await store.set(DOLAP, "onceki-" + id, { name: "Önceki kıyafet", wear: was, by: user.uid, char: id, createdAt: 1 });
      const now = view.chars.find((c) => c.id === id); if (!now) return d.close(); await store.set(path, id, { look: { ...look } }); d.close(); toast(`${now.name} üstünü değiştirdi.`);
    });
  }
  function maker(c, npc = !!c && c.owner === "npc") {
    let when = (c && c.when) || "ad";
    let look = { ...ART.DEFAULT_LOOK, ...(c && c.look && c.look.v === 3 ? ART.modern(c.look) : ART.PRESETS[gen().start][1]) }, image = (c && c.image) || null, cutout = !!(c && c.cutout), nation = (c && c.nation) || "", mood = "sakin", action = "", start = 0, tab = "Hazır";
    look.extras = [...(look.extras || [])]; look.cut = look.cut || ""; look.g = 1; /* bu kayıt güncel: eski kıyafet dönüşümü bir daha dokunmasın */ const L = ART.LABELS;
    const sw = (k) => `<fieldset data-f="${k}"><legend>${L[k]}</legend><div class="opts">${ART.SWATCHES[k].map((x, i) => `${x ? `<button type="button" class="sw" data-k="${k}" data-val="${x}" style="background:${x}" aria-label="${L[k]} ${i + 1}"></button>` : `<button type="button" data-k="${k}" data-val="">Doğal</button>`}`).join("")}<input type="color" data-color="${k}" aria-label="${L[k]}, özel renk"></div></fieldset>`;
    // yüz ve saç seçenekleri küçük resimleriyle görünür; yüzdeki izler takılardan ayrı durur
    const PICS = { jaw: "face", eyes: "face", brow: "face", nose: "face", lips: "face", hair: "bust", bangs: "bust", beard: "face" };
    const op = (k) => { const src = k === "iz" ? "extras" : k, list = Object.entries(ART.OPTIONS[src]).filter(([v]) => src !== "extras" || ART.YUZ.includes(v) === (k === "iz")); return `<fieldset data-f="${k}"><legend>${L[k]}</legend><div class="opts ${PICS[k] ? "pics" : ""}">${list.map(([v, t]) => `<button type="button" data-k="${src}" data-val="${v}">${PICS[k] ? `<img class="px" alt="" data-pic="${k}">` : ""}${t}</button>`).join("")}</div></fieldset>`; };
    let picT = 0; const pics = () => { clearTimeout(picT); picT = setTimeout(() => $$(`[data-pane="${tab}"] [data-pic]`, d).forEach((im, i) => setTimeout(() => { if (d.open) im.src = ART[PICS[im.dataset.pic]]({ ...look, cloak: ["kapuson", "tul", "pullu", "kukuleta", "duvakli"].includes(look.cloak) ? "yok" : look.cloak, extras: look.extras.filter((q) => ART.YUZ.includes(q) && q !== "boynuz"), [im.dataset.pic]: im.parentNode.dataset.val }, "sakin"); }, i * 8)), 60); };
    const dyes = `<fieldset><legend>Kıyafeti boya</legend><div class="opts"><button type="button" data-dye="">Boyama</button>${ART.DYES.map((x, i) => `<button type="button" class="sw" data-dye="${x}" style="background:${x}" aria-label="Kıyafet rengi ${i + 1}"></button>`).join("")}<input type="color" data-dyec aria-label="Kıyafet rengi, özel" value="#8c2326"></div></fieldset>`;
    let raw = null, dyed = "", part = "hepsi", keepC = "", cut = ""; const undye = () => { raw = null; dyed = ""; }, dyeAll = (c2) => { raw = raw || { ...look }; const keep = Object.fromEntries(["topColor", "bottomColor", "cloakColor", "liningColor", "bootColor"].map((q) => [q, raw[q]])); look = { ...look, ...keep }; if (c2) look = ART.dye(look, c2); else raw = null; dyed = c2; paint(); wear(); };
    let allEras = !gen().sets; const gk = gid(view.story), eras = Object.keys(ART.GENRES).sort((a, b) => (b === gk) - (a === gk));
    const OUT = "Kıyafetler", tabs = ["Hazır", OUT, ...Object.keys(ART.GROUPS)];
    const d = dialog(`<form method="dialog"><h2>${c ? (npc ? "NPC'yi düzenle" : "Karakteri düzenle") : npc ? "Yeni NPC" : "Yeni karakter"}</h2><div class="maker"><div class="preview"><div class="pic"><canvas role="img" aria-label="Karakter önizlemesi"></canvas><img class="big" alt="Karakter önizlemesi" hidden><img class="mini px" alt="Portre"></div>
      <div data-live><div class="opts">${Object.entries(ART.MOODS).map(([k, n]) => `<button type="button" data-mood="${k}">${n}</button>`).join("")}</div><div class="opts" style="margin-top:12px">${Object.entries(ART.ACTIONS).map(([k, n]) => `<button type="button" data-act="${k}">${n[0]}</button>`).join("")}</div></div>
      <div class="row" style="margin-top:8px"><button type="button" class="btn quiet" data-rand>Rastgele</button><button type="button" class="btn quiet" data-img>Kendi resmini yükle</button><button type="button" class="btn quiet" data-noimg>Piksel karaktere dön</button></div></div>
      <div><label class="field">Adı<input name="cname" maxlength="60" required value="${esc(c && c.name)}"></label>
      <div data-look><div class="tabs" role="tablist">${tabs.map((t) => `<button type="button" role="tab" data-tabx="${t}">${t}</button>`).join("")}</div>
      <div data-pane="Hazır"><p class="hint" style="margin-bottom:10px">Birinden başla, sonra diğer sekmelerde her parçayı değiştir.</p>${["", ...eras].map((q) => `<fieldset data-era="${q}">${q ? `<legend>${ART.GENRES[q].name}</legend>` : ""}<div class="opts">${Object.entries(ART.PRESETS).filter(([, p]) => p.genre === q).map(([k, p]) => `<button type="button" data-preset="${k}">${p[0]}</button>`).join("")}</div></fieldset>`).join("")}</div>
      <div data-pane="${OUT}"><p class="hint" style="margin-bottom:10px">Yüzü, saçı ve bedeni aynı kalır. Bütün takımı giydir ya da tek parça alıp karıştır.</p><fieldset><legend>Ne alınsın?</legend><div class="opts">${Object.entries(ART.PARTS).map(([k, p]) => `<button type="button" data-part="${k}">${p[0]}</button>`).join("")}</div></fieldset><fieldset><legend>Kesim</legend><div class="opts"><button type="button" data-cut="">Bedenine göre</button><button type="button" data-cut="kadin">Kadın kesimi</button><button type="button" data-cut="erkek">Erkek kesimi</button></div></fieldset><fieldset><legend>Renkler</legend><div class="opts"><button type="button" data-keep="">Kıyafetin renkleri</button><button type="button" data-keep="1">Kendi renklerimi koru</button></div></fieldset>${dyes}<fieldset><legend>${c ? "Gardırop ve ortak dolap" : "Ortak dolap"}</legend><p class="hint" style="margin-bottom:8px">${c ? "Kaydettiğin kıyafet bu karakterin gardırobuna girer." : "İkiniz de görürsünüz, bütün hikâyelerde kullanılır."} Yüz, saç ve beden kaydedilmez.</p><div class="opts wear" data-closet></div><div class="row keep"><input data-oname maxlength="40" aria-label="Kıyafetin adı" placeholder="Kıyafetin adı, örn. ${gk === "orta" ? "Taç giyme töreni" : "Akşam yemeği"}"><button type="button" class="btn" data-osave>Üstündekini kaydet</button></div></fieldset>${outfitOrder(true).map((n) => `<fieldset data-era="${Object.keys(ART.GENRES).find((q) => ART.GENRES[q].sets.includes(n)) || gk}"><legend>${ART.NATIONS[n] ? `${badge(n, 18)} ${ART.NATIONS[n][0]}, ${ART.NATIONS[n][1].toLocaleLowerCase("tr")}` : ART.SETS[n] || n}</legend><div class="opts wear">${Object.keys(ART.OUTFITS[n]).map((c2) => `<button type="button" data-wear="${n}.${c2}"><img class="px" alt="">${ART.CLASSES[c2]}</button>`).join("")}</div></fieldset>`).join("")}</div>
      ${Object.entries(ART.GROUPS).map(([t, ks]) => `<div data-pane="${t}">${t === "Giysi" ? dyes : ""}${ks.map((k) => (ART.SWATCHES[k] ? sw(k) : op(k))).join("")}</div>`).join("")}<button type="button" class="more" data-eras>Başka dönemlerin parçalarını da göster</button></div>
      <fieldset data-land><legend>Ülkesi</legend><div class="opts">${Object.entries(ART.NATIONS).map(([k, n]) => `<button type="button" data-nat="${k}" title="${n[1]}">${badge(k, 18)}${n[0]}</button>`).join("")}</div></fieldset>
      ${npc ? `<fieldset><legend>Ne zaman konuşsun?</legend><div class="opts"><button type="button" data-when="ad">Adı geçince</button><button type="button" data-when="kendi">Kendi karar versin</button><button type="button" data-when="cagir">Sadece ben çağırınca</button></div></fieldset>` : ""}<label class="field">Kimdir? <small>${npc ? "Kişiliği, konuşma tarzı, ne istediği, sakladığı sırlar. Ne kadar iyi anlatırsan o kadar iyi canlandırır. Partnerin de bunu görebilir." : "Kişiliği, geçmişi, amacı. Yapay zekâ kitabı yazarken bunu okur."}</small><textarea name="bio" maxlength="3000">${esc(c && c.bio)}</textarea></label></div></div>
      <div class="row end">${c ? `<button type="button" class="btn quiet danger push" data-del>Karakteri sil</button>` : ""}<button type="button" class="btn" data-close>Vazgeç</button><button class="btn main">${c ? "Kaydet" : npc ? "NPC'yi oluştur" : "Karakteri oluştur"}</button></div></form>`, "wide");
    setBg($(".pic", d), view.story.scene); animate($(".pic canvas", d), () => [{ ...look, nation }, mood, action, start]);
    const press = (sel, f) => $$(sel, d).forEach((b) => b.setAttribute("aria-pressed", f(b)));
    let closet = [], every = [];
    const drawCloset = () => { const el = $("[data-closet]", d); el.innerHTML = closet.length ? closet.map((o) => `<div class="kept"><button type="button" data-kept="${esc(o.id)}"><img class="px" alt="">${esc(o.name)}</button><button type="button" class="drop" data-odel="${esc(o.id)}" aria-label="${esc(o.name)} kıyafetini sil">×</button></div>`).join("") : `<p class="hint">Henüz kayıtlı kıyafet yok.</p>`; if (tab === OUT) wear(); };
    const unCloset = store.watch(DOLAP, {}, (r) => { every = r; closet = r.filter((o) => o.wear && (!o.char || (c && o.char === c.id)) && ours(o, allEras)); if (d.open) drawCloset(); }, (e) => toast(explain(e))); d.addEventListener("close", unCloset);
    $("[data-oname]", d).onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $("[data-osave]", d).click(); } };
    $("[data-osave]", d).onclick = guard(async () => { const inp = $("[data-oname]", d), name = inp.value.trim(); if (!name) { inp.focus(); return toast("Önce kıyafete bir ad ver."); } await store.add(DOLAP, { name, wear: ART.strip(look), by: user.uid, genre: gid(view.story), ...(c ? { char: c.id } : {}) }); inp.value = ""; toast(`${name} ${c ? "gardıroba" : "ortak dolaba"} eklendi.`); });
    const wear = () => { $$("[data-kept]", d).forEach((b) => { const o = closet.find((x) => x.id === b.dataset.kept); if (o) b.firstChild.src = ART.character({ ...ART.wear(o.wear, "", look, part, !!keepC), nation }, "sakin"); }); $$("[data-wear]", d).forEach((b, i) => setTimeout(() => { if (d.open && tab === OUT) { const [n, c2] = b.dataset.wear.split("."); b.firstChild.src = ART.character({ ...ART.wear(n, c2, look, part, !!keepC, cut), nation: nation || (ART.NATIONS[n] ? n : "") }, "sakin"); } }, i * 12)); };
    const paint = () => { look = ART.kidSafe(look); $$("[data-k]", d).forEach((b) => (b.hidden = !ART.allowed(look, b.dataset.k, b.dataset.val) || (!allEras && !fits(gk, b.dataset.k, b.dataset.val) && !(b.dataset.k === "extras" ? look.extras.includes(b.dataset.val) : look[b.dataset.k] === b.dataset.val)))); $$("[data-era]", d).forEach((f) => (f.hidden = !allEras && !!f.dataset.era && f.dataset.era !== gk)); $("[data-eras]", d).hidden = allEras || ["Beden", "Yüz", "Saç"].includes(tab); $("[data-land]", d).hidden = !nation && !allEras && gk !== "orta"; $$("[data-color=lipColor]", d).forEach((i) => (i.hidden = ART.isKid(look))); const babe = look.build === "bebek", keepTabs = ["Hazır", "Beden", "Yüz", "Saç", "Pelerin ve zırh"], keepF = ["build", "skin", "eyeColor", "hairColor", "cloakColor", "liningColor"];
      $$("[data-act]", d).forEach((b) => (b.hidden = !canDo(look, b.dataset.act))); $$("[data-tabx]", d).forEach((b) => (b.hidden = babe && !keepTabs.includes(b.dataset.tabx))); $$("[data-f]", d).forEach((f) => (f.hidden = babe && !keepF.includes(f.dataset.f))); if (babe && !keepTabs.includes(tab)) tab = "Beden";
      $$('[data-wear="gunler.dugun"]', d).forEach((b) => (b.hidden = ART.isKid(look))); $(".pic .big", d).hidden = !image; if (image) $(".pic .big", d).src = image; $(".pic .mini", d).hidden = !!image; if (!image) $(".pic .mini", d).src = ART.bust({ ...look, nation }, mood); $(".pic canvas", d).hidden = !!image;
      press("[data-k]", (b) => (b.dataset.k === "extras" ? look.extras.includes(b.dataset.val) : look[b.dataset.k] === b.dataset.val)); press("[data-part]", (b) => b.dataset.part === part); press("[data-cut]", (b) => b.dataset.cut === cut); press("[data-keep]", (b) => b.dataset.keep === keepC); press("[data-dye]", (b) => b.dataset.dye === dyed); press("[data-mood]", (b) => b.dataset.mood === mood); press("[data-act]", (b) => b.dataset.act === action); press("[data-nat]", (b) => b.dataset.nat === nation); press("[data-when]", (b) => b.dataset.when === when);
      $$("[data-color]", d).forEach((i) => (i.value = look[i.dataset.color] || "#a8323e")); $$("[data-tabx]", d).forEach((b) => b.setAttribute("aria-selected", b.dataset.tabx === tab)); $$("[data-pane]", d).forEach((p) => (p.hidden = p.dataset.pane !== tab));
      if ($(`[data-pane="${tab}"] [data-pic]`, d)) pics(); $("[data-look]", d).hidden = $("[data-live]", d).hidden = $("[data-rand]", d).hidden = !!image; $("[data-noimg]", d).hidden = !image;
    };
    d.addEventListener("click", (e) => {
      if (e.target.closest("[data-eras]")) { allEras = true; closet = every.filter((o) => o.wear && (!o.char || (c && o.char === c.id))); paint(); return drawCloset(); }
      const del = e.target.closest("[data-odel]"); if (del) { const o = closet.find((x) => x.id === del.dataset.odel); return guard(async () => { if (o && await ask("Kıyafet silinsin mi?", `${o.name} dolaptan kalkar. Onu giyen karakterler değişmez.`, "Kıyafeti sil")) await store.del(DOLAP, o.id); })(); }
      const kept = e.target.closest("[data-kept]"); if (kept) { const o = closet.find((x) => x.id === kept.dataset.kept); if (!o) return; if (!keepC) undye(); look = ART.wear(o.wear, "", look, part, !!keepC); paint(); return wear(); }
      const b = e.target.closest("[data-k],[data-mood],[data-act],[data-nat],[data-tabx],[data-preset],[data-when],[data-wear],[data-dye],[data-part],[data-keep],[data-cut]"); if (!b) return; const q = b.dataset;
      if ("dye" in q) return dyeAll(q.dye); if ("part" in q || "keep" in q || "cut" in q) { if ("part" in q) part = q.part; else if ("cut" in q) cut = q.cut; else keepC = q.keep; paint(); return wear(); } if (q.preset || (q.wear && !keepC) || /^(top|bottom|cloak|lining|boot)Color$/.test(q.k)) undye();
      if (q.when) when = q.when; else if (q.mood) mood = q.mood; else if (q.act) { action = action === q.act ? "" : q.act; start = Date.now(); } else if (q.nat) nation = nation === q.nat ? "" : q.nat; else if (q.tabx) { tab = q.tabx; if (tab === OUT) wear(); } else if (q.wear) { const [n, c2] = q.wear.split("."); look = ART.wear(n, c2, look, part, !!keepC, cut); if (!nation && part === "hepsi" && ART.NATIONS[n]) nation = n; if (part !== "hepsi") wear(); }
      else if (q.preset) { look = { ...ART.PRESETS[q.preset][1], g: 1, cut: "", extras: [...ART.PRESETS[q.preset][1].extras] }; if (!ART.PRESETS[q.preset].genre && gk !== "orta" && gen().sets) look = ART.wear(gen().sets[0], gk === "gelecek" ? "kaskli" : "gunluk", look, "hepsi", false, ""); if (/sablon/.test(q.preset)) look.extras = look.extras.filter((v) => v !== "kask"); }
      else if (q.k === "extras") look.extras = look.extras.includes(q.val) ? look.extras.filter((x) => x !== q.val) : [...look.extras, q.val];
      else { const sex = (b2) => (["ince", "kadin", "kiz"].includes(b2) ? "kadin" : "erkek"), was = sex(look.build); look[q.k] = q.val; if (q.k === "build" && sex(q.val) !== was && !look.cut) { undye(); look = ART.recut(look, was, sex(q.val)); } }
      paint();
    });
    $$("[data-color]", d).forEach((i) => (i.oninput = () => { undye(); look[i.dataset.color] = i.value; paint(); }));
    $$("[data-dyec]", d).forEach((i) => (i.oninput = () => dyeAll(i.value)));
    $("[data-rand]", d).onclick = () => { undye(); look = { ...ART.DEFAULT_LOOK, ...randomLook(), g: 1, cut: "" }; if (gk !== "orta") { const n = outfitOrder(false).filter((x) => ART.OUTFITS[x]), st = n[Math.floor(Math.random() * n.length)], o = Object.keys(ART.OUTFITS[st]).filter((x) => x !== "dugun"); look = ART.wear(st, o[Math.floor(Math.random() * o.length)], look, "hepsi", false, ""); } paint(); };
    $("[data-img]", d).onclick = guard(async () => { const f = await pickFile(); if (f) { ({ image, cutout } = await characterImage(f)); paint(); } });
    $("[data-noimg]", d).onclick = () => { image = null; paint(); };
    paint();
    const path = `stories/${view.sid}/characters`;
    $("form", d).onsubmit = guard(async (e) => {
      e.preventDefault(); const f = e.target, data = { name: f.cname.value.trim(), bio: f.bio.value.trim(), look, image, cutout: !!image && cutout, nation, ...(npc ? { owner: "npc", ownerName: "", when } : { owner: user.uid, ownerName: user.name }) }; if (!data.name) return;
      d.close(); if (c) await store.set(path, c.id, data); else { const id = await store.add(path, data); if (!npc) view.voice = id; if (!npc) pref.set("voice-" + view.sid, id); if (view.tab === "sohbet") { voices(); drawStage(); } }
      toast(c ? "Karakter kaydedildi." : `${data.name} hikâyeye katıldı.`);
    });
    if (c) $("[data-del]", d).onclick = guard(async () => { d.close(); if (await ask("Karakter silinsin mi?", `${c.name} listeden kalkar. Yazdığı mesajlar adıyla birlikte kalır.`, "Karakteri sil")) { await store.del(path, c.id); await Promise.all(every.filter((o) => o.char === c.id).map((o) => store.del(DOLAP, o.id))); } });
  }

  /* ---------- Kitap ---------- */
  const paras = (t) => String(t).split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean).map((p) => (/^(\*\s*){1,3}$|^[-—#]{3,}$/.test(p) ? `<p class="br">* * *</p>` : `<p>${fmt(p)}</p>`)).join("");
  function book(root) {
    const ch = view.chapters, i = view.page === null || view.page > ch.length ? (ch.length ? ch.length - 1 : 0) : view.page, cur = ch[i];
    root.innerHTML = `<main class="book"><aside class="toc"><h2>${esc(view.story.title)}</h2><ol>${ch.map((c, k) => `<li><button data-p="${k}" ${k === i ? "aria-current=true" : ""}>${k + 1}. ${esc(c.title)}</button></li>`).join("")}<li><button data-p="${ch.length}" ${!cur ? "aria-current=true" : ""}>Yeni bölüm yaz</button></li></ol>${ch.length ? `<button class="btn" data-print>Yazdır veya PDF yap</button>` : ""}</aside><article class="read"></article></main>`;
    $$("[data-p]", root).forEach((b) => (b.onclick = () => { view.page = +b.dataset.p; frame(); }));
    if ($("[data-print]", root)) $("[data-print]", root).onclick = () => { $("#print").innerHTML = `<h1>${esc(view.story.title)}</h1>` + ch.map((c, k) => `<section><p>${k + 1}. Bölüm</p><h2>${esc(c.title)}</h2><div class="prose">${paras(c.text)}</div></section>`).join(""); window.print(); };
    const r = $(".read", root);
    if (!cur) return newChapter(r);
    r.innerHTML = `<div class="plate"></div><p class="no">${i + 1}. bölüm</p><h2>${esc(cur.title)}</h2><div class="prose">${paras(cur.text)}</div><div class="pager">${i ? `<button class="btn" data-g="${i - 1}">Önceki bölüm</button>` : "<span></span>"}<button class="btn main" data-g="${i + 1}">${i + 1 < ch.length ? "Sonraki bölüm" : "Yeni bölüm yaz"}</button></div><div class="row" style="margin-top:26px"><button class="btn quiet" data-ed style="margin-left:-8px">Bölümü düzenle</button>${i === ch.length - 1 ? `<button class="btn quiet danger" data-del>Bölümü sil ve yeniden yaz</button>` : ""}</div>`;
    setBg($(".plate", r), cur.scene || { id: "arsiv", time: "aksam" });
    $$("[data-g]", r).forEach((b) => (b.onclick = () => { view.page = +b.dataset.g; frame(); }));
    $("[data-ed]", r).onclick = () => {
      const d = dialog(`<form method="dialog" class="draft"><h2>Bölümü düzenle</h2><label class="field">Başlık<input name="ct" maxlength="140" required value="${esc(cur.title)}"></label><label class="field">Metin<textarea name="cx">${esc(cur.text)}</textarea></label><div class="row end"><button type="button" class="btn" data-close>Vazgeç</button><button class="btn main">Kaydet</button></div></form>`, "wide");
      $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); const f = e.target; d.close(); await store.set(`stories/${view.sid}/chapters`, cur.id, { title: f.ct.value.trim() || cur.title, text: f.cx.value.trim() || cur.text }); toast("Bölüm kaydedildi."); });
    };
    if ($("[data-del]", r)) $("[data-del]", r).onclick = guard(async () => { if (await ask("Bölüm silinsin mi?", "Bölümün metni kalıcı olarak silinir. Sohbet mesajları durur, bu olayları yeniden yazdırabilirsiniz.", "Bölümü sil")) { await store.dropChapter(view.sid, cur); toast("Bölüm silindi. Mesajlar yeni bölüm için hazır."); } });
  }

  async function gather() {
    const seen = view.story.bookedUntil || null;
    const rows = (await store.list(`stories/${view.sid}/messages`, { after: seen, first: 800 })).filter((m) => !m.pending);
    const take = []; let size = 0;
    for (const m of rows) { const n = m.kind === "ooc" ? 0 : (m.text || "").length + 20; if (size + n > CHAPTER_CHARS && take.length) break; size += n; take.push(m); }
    const real = (a) => a.filter((m) => ["ic", "narr", "dice"].includes(m.kind)).length;
    return { seen, take, count: real(take), rest: real(rows) - real(take), full: rows.length === 800, next: take.length ? take[take.length - 1].ts : null };
  }
  function buildPrompt(g, wish) {
    const cn = (m) => (view.chars.find((c) => c.id === m.char) || {}).name || m.charName;
    const last = view.chapters[view.chapters.length - 1];
    const firstScene = g.take.find((m) => m.kind === "scene");
    const opening = firstScene === g.take[0] ? "" : [...view.chapters].reverse().map((c) => c.endPlace).find(Boolean) || "";
    const lines = g.take.filter((m) => m.kind !== "ooc").map((m) => (m.kind === "scene" ? `[MEKÂN: ${m.text}]` : m.kind === "narr" ? `[ANLATICI] ${m.text}` : m.kind === "dice" ? `[ZAR] ${m.text}` : `${cn(m)}${[m.mood && m.mood !== "sakin" && ART.MOODS[m.mood] ? ART.MOODS[m.mood].toLocaleLowerCase("tr") : "", ART.ACTIONS[m.action] && !m.text.includes(ART.ACTIONS[m.action][1]) ? ART.ACTIONS[m.action][1] : ""].filter(Boolean).join("; ").replace(/^(.+)$/, " ($1)")}${m.think ? " [İÇ SES]" : ""}: ${m.text}`));
    return `Sen deneyimli bir romancısın. Aşağıda iki kişinin birlikte yazdığı bir rol yapma sohbeti var. Bunu akıcı bir romanın ${view.chapters.length + 1}. bölümüne dönüştür.
${gen().era}

Kurallar:
- Türkçe yaz (sohbet başka bir dildeyse o dilde yaz). Geçmiş zaman ve üçüncü şahıs anlatım kullan.
- Sohbetteki olayların sırasına ve sonucuna sadık kal. Yeni olay, yeni karakter ya da sohbette olmayan önemli bir bilgi ekleme.
- Hiçbir önemli konuşmayı ya da olayı atlama; özet çıkarma, sahneyi roman gibi yaşat. Konuşmaları anlamını bozmadan düzeltebilirsin.
- Duygu, mekân ve hareket betimlemesiyle zenginleştir. Yıldız ya da parantez içindeki yazılar karakterin hareketi ve ruh hâlidir.
- Bölümü sohbetin bittiği yerde bitir; sonrasını tahmin etme.
- [ZAR] satırları dövüşün ve denemelerin sonucudur. Sonucuna sadık kalıp sahne olarak anlat; zardan, sayılardan ve can puanından söz etme.${loveRule()}${kidRule()}
- [İÇ SES] satırları karakterin söylemediği düşüncelerdir. Konuşma olarak yazma, iç monolog ya da düşünce olarak anlat. Öteki karakterler bunları bilmez. ÖZET kısmına iç sesleri yazma.
- Mekân ya da zaman değişince araya tek başına * * * satırı koy. Başka biçimlendirme kullanma.
${wish ? `- Yazarların özel isteği: ${wish}\n` : ""}
HİKÂYENİN ADI: ${view.story.title}
${view.story.notes ? `DÜNYA VE KURALLAR:\n${view.story.notes}\n` : ""}
KARAKTERLER:
${view.chars.map((c) => `- ${c.name}${ART.NATIONS[c.nation] ? ` (${ART.NATIONS[c.nation][0]}, ${ART.NATIONS[c.nation][1].toLocaleLowerCase("tr")})` : ""}: ${c.bio || "bilgi verilmemiş"}`).join("\n") || "- bilgi yok"}
${view.chapters.length ? `\nÖNCEKİ BÖLÜMLERİN ÖZETİ:\n${view.chapters.map((c, i) => `${i + 1}. ${c.title}: ${c.summary || ""}`).join("\n")}\n\nBİR ÖNCEKİ BÖLÜMÜN SON SATIRLARI (tekrar etme, buradan devam et):\n${last.text.slice(-1200)}\n` : ""}${opening ? `\nBAŞLANGIÇ MEKÂNI: ${opening}\n` : ""}
SOHBET:
${lines.join("\n")}
SOHBETİN SONU

Cevabını tam olarak şu biçimde ver, başka hiçbir şey ekleme:
BAŞLIK: (kısa bir bölüm başlığı)
(bölümün metni)
ÖZET: (bölümde olanların 3-4 cümlelik özeti)`;
  }
  function parse(raw) {
    let t = raw.replace(/\r/g, "").replace(/^\s*```\w*\n|\n```\s*$/g, "").trim(), title = "", summary = "";
    const h = t.match(/^[\s*#_]*BAŞLIK\s*:[ \t*_]*(.+)$/im); if (h) { title = h[1].replace(/[*_#]+$/g, "").trim(); t = t.slice(t.indexOf(h[0]) + h[0].length); }
    const all = [...t.matchAll(/\n[ \t*#_]*ÖZET\s*:[ \t*_]*/g)], z = all[all.length - 1]; if (z) { summary = t.slice(z.index + z[0].length).trim(); t = t.slice(0, z.index); }
    return { title: title || `${view.chapters.length + 1}. bölüm`, text: t.trim(), summary: summary.slice(0, 1500) };
  }
  async function gemini(prompt, o = {}) {
    const key = o.key || pref.get("key"), want = pref.get("model") || MODELS[0]; let fail;
    const own = want && !MODELS.includes(want) ? [want] : [], line = o.json ? [...own, ...CHAT, ...MODELS] : [want, ...MODELS];
    const list = [...new Set(line)], awake = list.filter((m) => !(tired[m] > Date.now()));
    for (const model of awake.length ? awake : list) {
      let res;
      try { res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: o.json ? { maxOutputTokens: 8000, responseMimeType: "application/json" } : { maxOutputTokens: 40000 } }) }); }
      catch { throw new Error("Yapay zekâya bağlanılamadı. İnternetini kontrol edip tekrar dene."); }
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        const c = (j.candidates || [])[0], text = ((c && c.content && c.content.parts) || []).filter((p) => !p.thought).map((p) => p.text || "").join("");
        if (c && c.finishReason === "MAX_TOKENS") throw new Error(o.json ? "Cevap yarıda kesildi. Tekrar dene." : "Bölüm yarıda kesildi, bu yüzden kaydetmedim. Tekrar dene ya da kendi yapay zekânla yazdır.");
        if (!text.trim() || (c.finishReason && c.finishReason !== "STOP")) throw new Error(o.json ? "Gemini bu sahneye cevap vermedi. İçeriği uygun bulmamış olabilir." : "Gemini bu bölümü yazmadı. İçeriği uygun bulmamış olabilir. Kendi yapay zekânla yazdırmayı deneyebilirsin.");
        return text;
      }
      const msg = (j.error && j.error.message) || "";
      if (res.status === 401 || res.status === 403 || /api key/i.test(msg)) throw new Error("Gemini anahtarı kabul edilmedi. Ayarlar'dan anahtarı kontrol et.");
      if (res.status === 429) tired[model] = Date.now() + 1800000;
      fail = res.status === 429 ? "Gemini'nin ücretsiz sınırı doldu. Biraz sonra tekrar dene." : res.status === 404 ? "Ayarlardaki model bulunamadı. Ayarlar'dan güncel bir model adı yaz." : `Gemini şu an yanıt vermiyor (${res.status}). ${msg}`;
      if (![404, 429, 500, 503].includes(res.status)) break;
    }
    throw new Error(fail);
  }

  async function newChapter(r) {
    if (view.draft) return draftForm(r);
    const mine = view; r.innerHTML = `<div class="next-ch"><p>Mesajlara bakılıyor…</p></div>`;
    let g; try { g = await gather(); } catch (e) { r.innerHTML = `<div class="next-ch"><h3>Mesajlar okunamadı</h3><p>${esc(explain(e))}</p></div>`; return; }
    if (view !== mine || !r.isConnected) return;
    const n = view.chapters.length + 1;
    if (!g.count) { r.innerHTML = `<div class="next-ch"><h3>${n}. bölüm için henüz bir şey yok</h3><p>${n > 1 ? "Yazdığınız her şey kitapta. " : ""}Sohbette biraz ilerleyin, sonra buraya dönüp bölümü yazdırın.</p><button class="btn main">Sohbete git</button></div>`; $(".btn", r).onclick = () => go(view.sid, "sohbet"); return; }
    const has = !!pref.get("key");
    r.innerHTML = `<div class="next-ch"><h3>${n}. bölümü yazdır</h3><p>Kitaba girmemiş ${g.count + g.rest}${g.full ? "'den fazla" : ""} mesajınız var. ${g.rest ? `Hepsi tek bölüme sığmıyor, bu bölüm ilk ${g.count} mesajı anlatacak.` : "Bölüm şu ana kadar yazdıklarınızı anlatacak."}</p>
      <label class="field">Özel isteğin var mı? <small>İsteğe bağlı. Örneğin "daha şiirsel olsun" veya "Elif'in gözünden anlat".</small><input data-wish maxlength="400"></label>
      <div class="row"><button class="btn ${has ? "main" : ""}" data-auto>${has ? "Bölümü yazdır" : "Gemini anahtarı ekle"}</button><button class="btn ${has ? "" : "main"}" data-hand>Kendi yapay zekâmla yazdır</button></div></div>`;
    const wish = () => $("[data-wish]", r).value.trim();
    const ready = (raw) => { const p = parse(raw); if (!p.text) throw new Error("Metin boş geldi. Tekrar dene."); const sc = g.take.find((m) => m.kind === "scene"), ends = g.take.filter((m) => m.kind === "scene").pop(); const lastCh = view.chapters[view.chapters.length - 1]; view.draft = { ...p, g, scene: (sc && sc.scene) || (lastCh && lastCh.scene) || view.story.scene || null, endPlace: ends ? ends.text : (lastCh && lastCh.endPlace) || "" }; };
    $("[data-auto]", r).onclick = async (e) => {
      if (!has) return settings();
      const b = e.target; b.disabled = $("[data-hand]", r).disabled = true; b.textContent = "Yazılıyor, bir iki dakika sürebilir…";
      try { const raw = await gemini(buildPrompt(g, wish())); if (view !== mine) return; ready(raw); if (view.tab === "kitap") { view.page = view.chapters.length; frame(); } else toast("Bölüm taslağı hazır. Kitap sayfasında seni bekliyor."); }
      catch (x) { toast(x.message); if (b.isConnected) { b.disabled = $("[data-hand]", r).disabled = false; b.textContent = "Bölümü yazdır"; } }
    };
    $("[data-hand]", r).onclick = () => {
      const prompt = buildPrompt(g, wish());
      const d = dialog(`<form method="dialog"><h2>Kendi yapay zekânla yazdır</h2><p>Metni kopyala ve Claude, ChatGPT veya Gemini'ye gönder. Gelen cevabın tamamını aşağıya yapıştır.</p><p style="margin:14px 0"><button type="button" class="btn main" data-copy>Metni kopyala</button></p><label class="field">Gelen cevap<textarea name="ans" rows="9" required></textarea></label><div class="row end"><button type="button" class="btn" data-close>Vazgeç</button><button class="btn main">Taslağı hazırla</button></div></form>`);
      $("[data-copy]", d).onclick = async (e) => {
        try { await navigator.clipboard.writeText(prompt); e.target.textContent = "Kopyalandı"; }
        catch { $(".field", d).insertAdjacentHTML("beforebegin", `<label class="field">Bunu elle kopyala<textarea rows="6" readonly>${esc(prompt)}</textarea></label>`); e.target.hidden = true; }
      };
      $("form", d).onsubmit = guard(async (e) => { e.preventDefault(); ready(e.target.ans.value); d.close(); view.page = view.chapters.length; frame(); });
    };
  }
  function draftForm(r) {
    const k = view.draft;
    r.innerHTML = `<form class="next-ch draft"><h3>${view.chapters.length + 1}. bölümün taslağı</h3><p>Oku, istediğin yeri değiştir. Kitaba ekleyince ikiniz de okuyabilirsiniz.</p><label class="field">Başlık<input name="ct" maxlength="140" required value="${esc(k.title)}"></label><label class="field">Metin<textarea name="cx" required>${esc(k.text)}</textarea></label><div class="row"><button class="btn main">Kitaba ekle</button><button type="button" class="btn quiet danger" data-no>Taslağı at</button></div></form>`;
    const f = $("form", r); f.oninput = () => { k.title = f.ct.value; k.text = f.cx.value; };
    $("[data-no]", r).onclick = async () => { if (await ask("Taslak atılsın mı?", "Bu taslak silinir. Mesajlarınız durur, bölümü yeniden yazdırabilirsin.", "Taslağı at")) { view.draft = null; frame(); } };
    f.onsubmit = async (e) => {
      e.preventDefault(); const b = $(".btn.main", f); b.disabled = true;
      try { view.draft = null; await store.saveChapter(view.sid, { title: k.title.trim(), text: k.text.trim(), summary: k.summary, scene: k.scene, endPlace: k.endPlace }, k.g.seen, k.g.next); toast("Bölüm kitaba eklendi."); }
      catch (x) { view.draft = k; b.disabled = false; toast(x.message === "STALE" ? "Sen yazdırırken partnerin de bir bölüm ekledi. Taslağındaki metni kopyala, sonra taslağı at ve onun bölümüne bak." : explain(x)); }
    };
  }

  /* ---------- Başlat ---------- */
  window.addEventListener("hashchange", route);
  openStore(CFG.firebase).then((s) => {
    store = s;
    store.onAuth((u) => {
      user = u ? { ...u } : null; stop(); if (storiesUnsub) storiesUnsub(); storiesUnsub = null; stories = null;
      if (!user) return login();
      app.innerHTML = `<p class="loading">Hikâyeler yükleniyor…</p>`;
      storiesUnsub = store.watch("stories", {}, (r) => { const first = !stories; stories = r; if (first) route(); else if (view.sid) storyChanged(); else lobby(); },
        (e) => { app.innerHTML = `<main class="lobby"><div class="sheet"><h1>Açılamadı</h1><p>${esc(explain(e))}</p>${store.demo ? "" : `<button class="btn main">Çıkış yap</button>`}</div></main>`; if ($(".btn")) $(".btn").onclick = () => store.signOut(); });
    });
  }).catch((e) => { console.error(e); app.innerHTML = `<p class="loading">Site açılamadı. İnternetini ve config.js dosyasını kontrol et.</p>`; });
})();
