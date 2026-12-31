/* Müzik çalar. Parçalar bu site için bestelendi ve kodla seslendirildi ("muzik" klasörü).
   Her dosyanın sonunda yankı kuyruğu var: bir sonraki tur, kuyruk sönerken başlar, böylece döngü duyulmaz. */
(function () {
  "use strict";
  const TRACKS = {
    sakin: ["Sakin an", "Arp ve flüt. Sohbet, yolculuk, gündelik sahneler.", 96],
    balo: ["Balo", "Çembalo ve kemanla karanlık bir vals.", 73.846],
    gerilim: ["Gerilim", "Kalp atışı, fısıldayan yaylılar. Sırlar, takip, tehlike.", 87.273],
    savas: ["Savaş", "Davullar, borular ve koro.", 62.609],
    huzun: ["Hüzün", "Yalnız bir çello. Veda, yas, pişmanlık.", 64]
  };
  let ctx = null, now = null, want = null, vol = 0.5; const files = new Map();
  function context() {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); try { navigator.audioSession.type = "playback"; } catch {} } // iPhone sessiz anahtarı açıkken de çalsın
    if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
    return ctx;
  }
  async function load(id) {
    if (!files.has(id)) files.set(id, fetch(`muzik/${id}.mp3`).then((r) => { if (!r.ok) throw new Error("yok"); return r.arrayBuffer(); }));
    let raw; try { raw = await files.get(id); } catch { files.delete(id); throw new Error("Müzik yüklenemedi. Bağlantını kontrol edip tekrar dene."); }
    const c = context(); return new Promise((ok, no) => c.decodeAudioData(raw.slice(0), ok, () => no(new Error("Bu tarayıcı müziği çalamadı."))));
  }
  function fade(p, sec) {
    if (!p) return; clearTimeout(p.timer); const t = ctx.currentTime; p.gain.gain.cancelScheduledValues(t); p.gain.gain.setValueAtTime(p.gain.gain.value, t); p.gain.gain.linearRampToValueAtTime(0, t + sec);
    setTimeout(() => { p.src.forEach((s) => { try { s.stop(); } catch {} }); p.gain.disconnect(); }, sec * 1000 + 200);
  }
  function lap(p) { // turları önceden sıraya koy
    while (p.next < ctx.currentTime + 12) { const s = ctx.createBufferSource(); s.buffer = p.buf; s.connect(p.gain); s.start(p.next); p.src.push(s); s.onended = () => { p.src = p.src.filter((x) => x !== s); }; p.next += p.loop; }
    p.timer = setTimeout(() => now === p && lap(p), 3000);
  }
  window.Music = {
    TRACKS,
    get playing() { return want; },
    async play(id) {
      if (!TRACKS[id]) return Music.stop(); if (want === id) { if (ctx) context(); return; }
      want = id; const buf = await load(id).catch((e) => { if (want === id) want = null; throw e; }); if (want !== id) return;
      const g = ctx.createGain(), t = ctx.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (now ? 2.5 : 1)); g.connect(ctx.destination);
      fade(now, 2.5); now = { id, buf, gain: g, src: [], next: t + 0.08, loop: TRACKS[id][2] }; lap(now);
    },
    stop() { want = null; if (now) { fade(now, 1.5); now = null; } },
    volume(v) { vol = Math.max(0, Math.min(1, v)); if (now) { const t = ctx.currentTime; now.gain.gain.cancelScheduledValues(t); now.gain.gain.setTargetAtTime(vol, t, 0.08); } }
  };
  // tarayıcılar sesi ancak dokunuştan sonra açar; arka planda da susarız
  ["pointerup", "touchend", "keydown"].forEach((e) => document.addEventListener(e, () => { if (ctx && want && ctx.state !== "running") context(); }, { passive: true }));
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (want) context(); });
})();
