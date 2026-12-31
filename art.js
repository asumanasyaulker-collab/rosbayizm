/* Piksel karakterler burada, piksel piksel çizilir. Mekân resimleri "mekan" klasöründedir. */
(function () {
  "use strict";
  const W = 112, H = 192, CX = 56, GROUND = 186;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function mix(a, b, k) { const p = rgb(a), q = rgb(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, "0")).join(""); }
  const lum = (h) => { const p = rgb(h); return (0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]) / 255; };
  const safe = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : d);

  const OPTIONS = {
    build: { ince: "Kadın, ince", kadin: "Kadın, güçlü", genis: "Erkek", kasli: "Erkek, kaslı" },
    height: { kisa: "Kısa", orta: "Orta", uzun: "Uzun", dev: "Çok uzun" },
    hair: { kisa: "Kısa", daginik: "Dağınık", yele: "Yele", kut: "Küt", bukle: "Uzun bukleli", savrulan: "Savrulan", uzun: "Uzun düz", dalgali: "Uzun dalgalı", topuz: "Topuz", orgu: "Örgü", kuyruk: "At kuyruğu", kel: "Saçsız" },
    bangs: { var: "Kâkül", yan: "Yana düşen", yok: "Alın açık" },
    beard: { yok: "Yok", kirli: "Kirli sakal", biyik: "Bıyık", sakal: "Sakal", uzun: "Uzun sakal" },
    top: { gomlek: "Gömlek", ceket: "Düğmeli ceket", kravat: "Gömlek ve kravat", kaftan: "İşlemeli kaftan", sarinma: "Sarınma", korse: "Korse", yelek: "Deri yelek", zirh: "Zırh", ciplak: "Sade beden" },
    sleeve: { dar: "Dar", kabarik: "Kabarık", genis: "Geniş", ciplak: "Kolsuz", zirhli: "Zırhlı" },
    hands: { ciplak: "Çıplak el", eldiven: "Eldiven", kurk: "Kürk bileklik" },
    bottom: { sade: "Sade şort", pantolon: "Pantolon", salvar: "Şalvar", etek: "Uzun etek", yirtmac: "Yırtmaçlı etek", kabarik: "Kabarık etek", zirhli: "Zırhlı" },
    feet: { cizme: "Çizme", yalin: "Yalın ayak" },
    cloak: { yok: "Yok", uzun: "Uzun pelerin", yaka: "Dik yakalı", yirtik: "Yırtık pelerin", kisa: "Omuz pelerini", kapuson: "Kapüşonlu", palto: "Uzun palto", sal: "Çöl atkısı" },
    shoulder: { yok: "Yok", celik: "Çelik", tek: "Tek omuz zırhı", dikenli: "Dikenli", kurk: "Kürk" },
    belt: { yok: "Yok", deri: "Deri kemer", capraz: "Çapraz kemer", isleme: "İşlemeli kuşak" },
    item: { yok: "Yok", kilic: "Büyük kılıç", hancer: "Hançer", balta: "Balta", tirpan: "Tırpan", asa: "Asa", baston: "Baston", yay: "Yay", kitap: "Kitap", kalkan: "Kılıç ve kalkan" },
    extras: { demirtac: "Demir taç", altintac: "Altın taç", duvak: "Duvak", hale: "Hale", islem: "Kenar işlemesi", pece: "Peçe", kupe: "Küpe", kolye: "Üçgen kolye", yara: "Yara izi", dovme: "Yüz dövmesi", elf: "Sivri kulak", boynuz: "Boynuz", sapka: "Geniş kenarlı şapka", kanat: "Kanatlar", bant: "Göz bandı", isilti: "Işıyan gözler" }
  };
  const LABELS = { build: "Beden", height: "Boy", feet: "Ayaklar", hair: "Saç", bangs: "Kâkül", beard: "Sakal", top: "Üst", sleeve: "Kollar", hands: "Eller", bottom: "Alt", cloak: "Pelerin", shoulder: "Omuzluk", belt: "Kemer", item: "Eldeki eşya", extras: "Aksesuarlar", skin: "Ten", hairColor: "Saç rengi", eyeColor: "Göz rengi", topColor: "Üst rengi", bottomColor: "Alt rengi", cloakColor: "Pelerin rengi", liningColor: "Astar rengi", metalColor: "Metal ve işleme", bootColor: "Deri ve çizme" };
  const GROUPS = { "Beden ve yüz": ["build", "height", "skin", "eyeColor", "hair", "bangs", "hairColor", "beard"], "Giysi": ["top", "topColor", "sleeve", "hands", "bottom", "bottomColor", "feet", "belt", "bootColor"], "Pelerin ve zırh": ["cloak", "cloakColor", "liningColor", "shoulder", "metalColor"], "Eşya": ["item", "extras"] };
  const MOODS = { sakin: "Sakin", mutlu: "Mutlu", utangac: "Utangaç", kizgin: "Kızgın", uzgun: "Üzgün", saskin: "Şaşkın" };
  const cloths = ["#24232c", "#262c44", "#3a3433", "#5e1c24", "#382850", "#2a3d36", "#6b5540", "#8b8595", "#d6ccb8"];
  const SWATCHES = {
    skin: ["#f2dccd", "#e4bc9f", "#c98f6b", "#a06a48", "#734730", "#4b2e25", "#b3b0c8", "#8fa08e"],
    hairColor: ["#1b1922", "#33241f", "#603a26", "#96643a", "#cfa765", "#e8dcc2", "#7a2723", "#aeb1c2", "#40508a"],
    eyeColor: ["#7fa6c9", "#5b3a26", "#a07a34", "#5a8655", "#3f6fb0", "#8c60ac", "#b8323a"],
    topColor: cloths, bottomColor: cloths, cloakColor: cloths,
    liningColor: ["#8c2326", "#262c44", "#44305e", "#2d4a3e", "#7a5a2e", "#1b1922", "#d6ccb8"],
    metalColor: ["#8a8d9b", "#c39b4e", "#5b5d6b", "#a8683c", "#c8ccd8"],
    bootColor: ["#2a2326", "#4a3226", "#6b4630", "#3c3f4c", "#cfc6b2"]
  };
  const DEFAULT_LOOK = { v: 3, build: "genis", height: "orta", feet: "cizme", skin: "#f2dccd", hair: "bukle", hairColor: "#1b1922", eyeColor: "#7fa6c9", bangs: "yan", beard: "yok", top: "gomlek", topColor: "#8c2326", sleeve: "dar", hands: "ciplak", bottom: "pantolon", bottomColor: "#24232c", cloak: "uzun", cloakColor: "#24232c", liningColor: "#8c2326", shoulder: "yok", metalColor: "#8a8d9b", bootColor: "#2a2326", belt: "deri", item: "yok", extras: [] };
  const BASE = { top: "ciplak", topColor: "#8b8595", sleeve: "ciplak", hands: "ciplak", bottom: "sade", bottomColor: "#8b8595", feet: "yalin", belt: "yok", cloak: "yok", shoulder: "yok", item: "yok", extras: [] };
  const LIGHT = "#d6ccb8";
  const PRESETS = {
    kadinsablon: ["Kadın şablonu", { ...BASE, build: "ince", hair: "topuz", bangs: "var" }],
    erkeksablon: ["Erkek şablonu", { ...BASE, build: "genis", height: "uzun", hair: "kisa" }],
    kral: ["Kral", { height: "uzun", cloak: "kisa", extras: ["demirtac", "kolye"] }],
    kumandan: ["Kumandan", { height: "uzun", eyeColor: "#5b3a26", hair: "savrulan", top: "ceket", topColor: "#262c44", bottomColor: "#24232c", cloakColor: "#262c44", liningColor: "#1b1922", hands: "eldiven", shoulder: "tek", belt: "capraz", bootColor: "#4a3226", extras: ["demirtac"] }],
    kralice: ["Kraliçe", { build: "ince", hair: "dalgali", top: "kaftan", topColor: LIGHT, sleeve: "genis", hands: "eldiven", bottom: "etek", bottomColor: LIGHT, cloakColor: LIGHT, liningColor: LIGHT, metalColor: "#c39b4e", bootColor: "#cfc6b2", belt: "isleme", extras: ["altintac", "duvak", "islem"] }],
    ortulu: ["Ada kraliçesi", { build: "ince", hair: "dalgali", bangs: "yok", top: "sarinma", topColor: LIGHT, bottom: "etek", bottomColor: LIGHT, cloakColor: LIGHT, liningColor: "#8b8595", metalColor: "#c39b4e", bootColor: "#cfc6b2", belt: "yok", extras: ["altintac", "duvak"] }],
    surgun: ["Sürgün", { height: "uzun", hair: "savrulan", beard: "kirli", top: "yelek", topColor: "#3a3433", cloak: "yirtik", liningColor: "#5e1c24", hands: "eldiven", shoulder: "kurk", item: "kilic", belt: "capraz", extras: ["yara"] }],
    kahin: ["Kâhin", { build: "ince", height: "kisa", hair: "uzun", hairColor: "#aeb1c2", top: "korse", topColor: "#382850", sleeve: "genis", bottom: "yirtmac", bottomColor: "#382850", cloak: "kapuson", liningColor: "#44305e", metalColor: "#c39b4e", item: "asa", extras: ["isilti", "islem"] }],
    suikastci: ["Suikastçı", { build: "kadin", hair: "kuyruk", hairColor: "#7a2723", top: "korse", topColor: "#24232c", sleeve: "ciplak", hands: "eldiven", cloak: "sal", cloakColor: "#5e1c24", shoulder: "tek", item: "hancer", belt: "capraz" }],
    vezir: ["Karanlık vezir", { height: "dev", hair: "kel", beard: "uzun", top: "kaftan", topColor: "#24232c", cloak: "yaka", liningColor: "#8c2326", metalColor: "#c39b4e", item: "kitap", hands: "eldiven", extras: ["islem", "dovme"] }],
    savasci: ["Savaşçı", { build: "kasli", height: "dev", hair: "yele", hairColor: "#7a2723", beard: "uzun", top: "ciplak", sleeve: "ciplak", hands: "kurk", bottom: "salvar", bottomColor: "#3a3433", cloak: "yok", shoulder: "kurk", cloakColor: "#3a3433", bootColor: "#4a3226", item: "balta", extras: ["yara"] }]
  };
  Object.values(PRESETS).forEach((p) => (p[1] = { ...DEFAULT_LOOK, ...p[1] }));

  /* ---------- Yedi ülke ve ada: 11x11 piksel armalar ---------- */
  const NATIONS = {
    ira: ["Ira", "Öfke", "#b52b30", ".....#..........#.........###........###........###........###......#.###.#....#######.......#..........#.........###...."],
    superbia: ["Superbia", "Kibir", "#8a6ad0", "...........#....#....###..###..####..###..###.##.#.##.#######################.#########.............#########............"],
    avaritia: ["Avaritia", "Açgözlülük", "#cda143", "...#####....##.....##..#...#...#.#...###...##..#####..##.#######.##..#####..##...###...#.#...#...#..##.....##....#####..."],
    luxuria: ["Luxuria", "Şehvet", "#c24478", ".............##...##...####.####.#####.#########...#########.#####.#########...#######.....#####.......###.........#....."],
    invidia: ["Invidia", "Haset", "#4a9a68", "..............#####.....#.....#...#..###..#.#..##.##..##..#...#..##..##.##..#.#..###..#...#.....#.....#####.............."],
    gula: ["Gula", "Oburluk", "#c4733a", ".#########..#.......#..#########...#######.....#####.......###.........#..........#.........###......#######............."],
    acedia: ["Acedia", "Tembellik", "#7896ba", "...####......####......####.......###.......####.......####......#####.....##.####...##..#########...#######......###...."],
    ada: ["Sürgün adası", "Yeni krallık", "#cfc9de", ".....#..........###........#.........###........###.......#####.....#######...#########............##.###.###...#...#...#"]
  };
  function sigil(id, size = 22) {
    if (!NATIONS[id]) return ""; let r = ""; [...NATIONS[id][3].slice(0, 121)].forEach((c, i) => { if (c === "#") r += `M${i % 11} ${Math.floor(i / 11)}h1v1h-1z`; });
    return `<svg viewBox="0 0 11 11" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true"><path d="${r}" fill="currentColor"/></svg>`;
  }

  /* ---------- Piksel motoru ---------- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hash = (n) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };
  const ramps = new Map();
  const skins = new Set();
  function ramp(c, isSkin) { // 6 ton: kontur, derin gölge, gölge, orta, ışık, parıltı
    if (isSkin) { skins.add(c); ramps.set(c, [mix(c, "#4a1420", 0.74), mix(c, "#8c3440", 0.56), mix(c, "#c4585c", 0.34), c, mix(c, "#ffeede", 0.32), mix(c, "#fff6ea", 0.62)]); }
    if (!ramps.has(c)) { const b = lum(c) < 0.16 ? mix(c, "#7a6a6c", 0.2) : c; ramps.set(c, [mix(b, "#070508", 0.86), mix(b, "#0c080c", 0.68), mix(b, "#170f18", 0.4), b, mix(b, "#ead6c8", 0.2), mix(b, "#fff0dc", 0.48)]); }
    return ramps.get(c);
  }
  let G, OY = 0, T0 = 0, ST = 1.14, MODE = 0, WIND = 1, SH = 13.5; // MODE 0: yarım profil, 1: düz, 2: yalnızca baş kayması
  const HX = 3, SWAY = [[0, 3], [38, 3], [46, 1.4], [56, 1.4], [68, 0.2], [80, -1.2], [92, -1.2], [116, -0.6], [162, 0]];
  const sway = (y) => { for (let i = 1; i < SWAY.length; i++) if (y <= SWAY[i][0]) { const [a, b] = SWAY[i - 1], [c, d] = SWAY[i]; return b + ((d - b) * (y - a)) / (c - a); } return 0; };
  // Boy: boyundan aşağısı uzar, yüz aynı kalır
  const HY = (y) => (MODE === 0 && y < 17 ? 17 - (17 - y) * 0.8 : y);
  const YM = (y0) => { const y = HY(y0); return (y <= 42 ? y : 42 + (y - 42) * ST) + T0; }, YI = (y) => { const q = y - T0; return q <= 42 ? q : 42 + (q - 42) / ST; };
  function warp(x, y) {
    if (MODE === 1) return x; if (MODE === 2) return x + HX;
    const d = x - CX, k = Math.max(0, Math.min(1, (y - 36) / 8));
    const head = d * (d < 0 ? 0.95 : 0.9) + 1.5 * Math.max(0, 1 - (d / 11) ** 2) - (d < -7 && y < 33 ? 0.6 : 0) - 4 * Math.max(0, Math.min(1, (y - 33) / 3)) * Math.max(0, 1 - (d / 9) ** 2); // boyun başın gerisinde kalır
    const w = SH + 3, bulge = y < 56 ? 2 * Math.max(0, (y - 45) / 11) : y < 84 ? 2 : Math.max(0, 2 - (y - 84) * 0.06), wind = WIND && d < -8 && y > 62 ? Math.min(1, (-d - 8) / 9) * (y - 62) * 0.115 : WIND && d > 13 && y > 62 ? -Math.min(1, (d - 13) / 8) * (y - 62) * 0.09 : 0;
    const body = (d < 0 ? d * 1.02 : d * 0.86) + bulge * Math.max(0, 1 - (d / w) ** 2) - wind;
    return CX + head * (1 - k) + body * k + sway(y);
  }
  const warp0 = (x, y) => { const m = MODE; MODE = 0; const r = warp(x, y); MODE = m; return r; };
  const px0 = (x, y) => Math.round(warp(x + 0.5, y) - 0.5);
  const raw = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) G[y * W + x] = c; };
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); const X = px0(x, y), a = Math.round(YM(y)), b = Math.max(a + 1, Math.round(YM(y + 1))); for (let q = a; q < b; q++) raw(X, q + OY, c); }, putAny = put;
  const at = (x, y) => { const X = px0(x, y), q = Math.round(YM(y)) + OY; return X >= 0 && q >= 0 && X < W && q < H ? G[q * W + X] : null; };
  const S = (half) => [...half.map(([d, y]) => [CX + d, y]), ...half.slice().reverse().map(([d, y]) => [CX - d, y])]; // simetrik
  const D = (pts, f = 1) => pts.map(([d, y]) => [CX + d * f, y]);
  function inside(p, x, y) { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) k = !k; return k; }
  const dense = (p) => { const r = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.abs(b[1] - a[1]) / 6), Math.ceil(Math.abs(b[0] - a[0]) / 6)); for (let j = 0; j < n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n; r.push([warp(x, y), YM(y) + OY]); } }); return r; };
  function part(poly, color, o = {}) {
    poly = dense(poly); const hole = o.hole && dense(o.hole);
    const r = Array.isArray(color) ? color : ramp(color), ys = poly.map((p) => p[1]), xs = poly.map((p) => p[0]), y0 = Math.max(0, Math.floor(Math.min(...ys)) - 2), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)) + 2), x0 = Math.max(0, Math.floor(Math.min(...xs)) - 4), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs)) + 4);
    const M = new Set(); for (let y = y0; y <= y1; y++) { const ly = YI(y - OY + 0.5); for (let x = x0; x <= x1; x++) { const wx = x + 0.5 - (o.wave ? o.wave(ly) : 0); if (inside(poly, wx, y + 0.5) && !(hole && inside(hole, wx, y + 0.5)) && !(o.cut && o.cut(x, ly))) M.add(y * W + x); } }
    for (let y = y0; y <= y1; y++) {
      let a = 1e9, b = -1; for (let x = x0; x <= x1; x++) if (M.has(y * W + x)) { a = Math.min(a, x); b = Math.max(b, x); } if (b < 0) continue;
      const w = b - a + 1, v = (y - y0) / (y1 - y0 || 1), ly = Math.floor(YI(y - OY + 0.01));
      for (let x = a; x <= b; x++) {
        const k = y * W + x; if (!M.has(k)) continue;
        const u = (x - a + 0.5) / w; let t = 3 + (0.42 - u) * (o.flat ? 0.8 : 2.9) - (o.fall ?? 0.7) * (v - 0.3) + (o.tone ? o.tone(x, ly, u, v) : 0);
        t += (((x + y) & 1) - 0.5) * (o.dither ?? 0);
        const late = !M.has(k + 1) || (!M.has(k + W) && !(o.open && y > y1 - 5)), early = !M.has(k - 1) || !M.has(k - W);
        G[k] = o.soft ? r[Math.max(1, Math.min(5, Math.round(t)))] : late ? r[0] : r[Math.max(1, Math.min(5, Math.round(t - (early ? 0.8 : 0))))];
      }
    }
  }
  // orta çizgi ve yarı genişlikten uzuv
  const tube = (q) => D([...q.map(([x, y, w]) => [x - w, y]), ...q.slice().reverse().map(([x, y, w]) => [x + w, y])]);
  const line = (x0, y0, x1, y1, c, w = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) put(x0 + ((x1 - x0) * i) / n + j, y0 + ((y1 - y0) * i) / n, c); };
  const fold = (n, amp = 0.95, bend = 1) => (x, y, u, v) => { const q = Math.sin(u * n * 3.14 + v * bend * 1.7 + Math.sin(y * 0.09) * 0.5); return (q > 0.5 ? 0.85 : q < -0.3 ? -1.25 : 0) * amp * (0.5 + v * 0.65); };
  // var olan piksellerin alt kenarına işleme
  function hem(poly, m, test) { poly = dense(poly); const r = ramp(m), M = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(poly, x + 0.5, y + 0.5)) M.push([x, y]); M.forEach(([x, y]) => { const e = [1, 2, 3].map((q) => !inside(poly, x + 0.5, y + q + 0.5)); if (test && !test(x, YI(y))) return; if (e[2]) raw(x, y, e[0] ? r[0] : (x + (e[1] ? 1 : 0)) % 4 === 0 ? r[2] : r[e[1] ? 3 : 4]); }); }

  const limb = (x0, y0, x1, y1, w0, w1) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, a = (y1 - y0) / l, b = (x0 - x1) / l; return [[x0 + a * w0, y0 + b * w0], [x1 + a * w1, y1 + b * w1], [x1 - a * w1, y1 - b * w1], [x0 - a * w0, y0 - b * w0]]; };
   const FACE_F = [
    "....ssssssss....", "..ssssssssssss..", "..sssssssssssss.", ".dssssssssssssso", ".dssssssssssssso", ".dssssssssssssso", ".dssllllllllllso", ".dsllllllllllllo", ".dslLLLLLllLLLLo", ".dslLwPiwllwPiLo", ".ddslwjkwllwjko.", "..dsllrrlllrrllo", "..dslllllllllllo", "..dsslllllllrlo.", "..ddslllllllllo.", "...dssllllllllo.", "...ddssllmmmlo..", "....ddsllnnllo..", "....odddsllllo..", "......oddsllo...", "........oooo...."];
  const FACE_M = [
    "....ssssssss....", "..ssssssssssss..", "..sssssssssssss.", ".dssssssssssssso", ".dssssssssssssso", ".dssssssssssssso", ".dssllllllllllso", ".dsllllllllllllo", ".dssLLLLLllLLLLo", ".dsslwPiwllwPiLo", ".ddslwjkwllwjko.", "..dsllrrlllrrllo", "..dslllllllllllo", "..dsslllllllrlo.", "..dsslllllllllo.", "..ddssllllllllo.", "..odddslsmmmlo..", "...odddsllnnlo..", "....oddddsllo...", ".....oodddslo...", "........oooo...."];
  function sprite(look, mood, F = {}) {
    OY = 0; const headY = (F.head || 0) + 4, free = F.hand, both = F.both, kneel = F.kneel;
    const k = { ...DEFAULT_LOOK, ...(look || {}) }; Object.keys(SWATCHES).forEach((q) => (k[q] = safe(k[q], DEFAULT_LOOK[q])));
    G = new Array(W * H).fill(null);
    ST = { kisa: 0.82, orta: 0.9, uzun: 0.98, dev: 1.08 }[k.height] || 0.9; T0 = 0; T0 = Math.round(GROUND - YM(154)); MODE = 0;
    const x = new Set(k.extras || []), strong = k.build === "kadin", slim = k.build === "ince" || strong, big = k.build === "kasli";
    const s = strong ? 12.2 : slim ? 10.4 : big ? 18.6 : 15.2, wa = strong ? 6.6 : slim ? 5.4 : big ? 11 : 9, hp = strong ? 11.6 : slim ? 10.4 : big ? 11.4 : 10;
    SH = s; const skin = ramp(k.skin, 1), metal = ramp(k.metalColor), lea = k.bootColor, armor = lum(k.metalColor) > 0.5 && rgb(k.metalColor)[2] < 110 ? "#646674" : k.metalColor;
    const gold = metal, trim = x.has("islem"), T = k.topColor, B = k.bottomColor, C = k.cloakColor, coat = k.cloak === "palto";
    const ink = "#0b0812"; if (kneel || (free && k.item === "kalkan")) k.item = "yok";

    /* arka: hale, silah gövdesi, pelerin */
    if (x.has("hale")) { for (let a = 0; a < 360; a += 1) { const q = (a * Math.PI) / 180; [19, 20].forEach((r) => put(CX - 0.5 + Math.cos(q) * r, 26 + Math.sin(q) * r, r === 19 ? metal[2] : metal[4])); if (a % 20 === 0) for (let r = 21; r < (a % 40 ? 24 : 28); r++) put(CX - 0.5 + Math.cos(q) * r, 26 + Math.sin(q) * r, metal[4]); } }
    const hx = Math.round(warp(CX - s - 2 - (slim ? 0.6 : 3.4), 86)), hy = 85; // eşyayı tutan el
    if (k.item === "tirpan") { MODE = 1; line(hx - 9, 146, hx + 30, 6, ink, 4); line(hx - 8, 146, hx + 31, 6, ramp("#6b5a52")[3], 2); MODE = 0; }
    if (x.has("kanat")) { const wing = (f, kx, sh) => { for (let i = 10; i >= 0; i--) { const t = i / 10, an = 1.3 - t * 1.75, l = 24 + t * 9, ax = 4 + t * 18, ay = 56 - Math.sin(t * 1.4) * 32, ex = ax + Math.cos(an) * l, ey = ay + Math.sin(an) * l, nx = -Math.sin(an) * 2.7, ny = Math.cos(an) * 2.7; part([[ax + nx, ay + ny], [ax + (ex - ax) * 0.8 + nx, ay + (ey - ay) * 0.8 + ny], [ex, ey], [ax + (ex - ax) * 0.7 - nx, ay + (ey - ay) * 0.7 - ny], [ax - nx * 1.2, ay - ny * 1.2]].map(([d, y]) => [CX + f * d * kx, y]), C, { fall: 0.9, tone: (a, b, u) => sh + (i % 2 ? 0.3 : -0.3) }); } }; WIND = 0; const md = MODE; MODE = 1; wing(1, 0.62, -1.1); wing(-1, 1, 0.1); MODE = md; WIND = 1; }
    const cl = k.cloak;
    if (cl !== "yok" && cl !== "sal") {
      const rag = cl === "yirtik" ? (px, y) => y > 126 + hash(Math.floor(px / 2)) * 25 - Math.abs(px - CX) * 0.1 : (px, y) => y > (px < CX ? 151 : 144) + Math.sin(px * 0.45) * 1.6, tail = 5;
      const inner = [[CX + s - 1, 44], [CX + s + 7, 84], [CX + s + 13 + tail, 126], [CX + s + 17 + tail, 152], [CX - s - 14, 152], [CX - s - 11, 122], [CX - s - 6, 84], [CX - s + 1, 44]];
      part(inner, coat ? mix(C, "#0b0812", 0.45) : k.liningColor, { cut: rag, tone: (a, b, u, v) => fold(9)(a, b, u, v) - 1.2 - (u > 0.35 && u < 0.75 ? 0.8 : 0), fall: 0.9 });
      [[-1, 0], [1, tail]].forEach(([f, tl]) => { const p = D([[s - 4, 43], [s + 3, 46], [s + 8, 80], [s + 14 + tl, 122], [s + 19 + tl, 153], [s + 6 + tl * 0.5, 153], [s + 5 + tl * 0.4, 120], [s + 2, 80]], f); part(p, C, { cut: rag, tone: fold(4, 1) }); if (trim) line(CX + f * (s + 2) - (f < 0 ? 1 : 0), 82, CX + f * (s + 5 + tl * 0.45), 146, metal[3], 1); });
    }
    if (x.has("duvak")) part(S([[5, 10], [10, 14], [12, 28], [s + 2, 46], [s + 6, 74], [s + 1, 78], [0, 76]]), mix(C, "#cfc8bd", lum(C) > 0.5 ? 0 : 0.75), { tone: (a, b, u, v) => fold(9)(a, b, u, v) - 0.7 });

    /* arka saç */
    const hr = ramp(k.hairColor), strand = (a, b) => (hash(a * 3.7) - 0.5) * 1.5 + (Math.abs(b - (17.5 + (a - CX) ** 2 * 0.035)) < 1.1 ? 1.6 : 0) + (hash(a + Math.floor(b / 9) * 7) > 0.82 ? -0.8 : 0), hb = (p, o = {}) => part(p, k.hairColor, { fall: 0.2, tone: (a, b) => strand(a, b) - 1.1, ...o }), hf = (p, o = {}) => part(p, k.hairColor, { fall: 0.25, tone: strand, ...o });
    OY = headY;
    const wav = (amp, fr) => (y) => (y > 32 ? Math.sin(y * fr) * amp : 0), hs = k.hair;
    if (hs === "uzun") hb(S([[8, 16], [10, 30], [11, 78], [0, 80]]));
    if (hs === "dalgali") hb(S([[8, 16], [11, 34], [12.5, 74], [8, 82], [0, 78]]), { wave: wav(1.4, 0.32) });
    if (hs === "bukle") hb(S([[8, 14], [13, 28], [15, 50], [12, 58], [0, 54]]), { wave: wav(1.2, 0.7) });
    if (hs === "savrulan") { hb(D([[-6, 13], [-14, 18], [-22, 24], [-31, 27], [-24, 30], [-33, 36], [-24, 37], [-30, 46], [-21, 44], [-24, 56], [-16, 50], [-14, 60], [-9, 48], [-4, 44], [6, 40], [9, 20]])); hf(D([[-7, 14], [-15, 20], [-25, 22], [-19, 26], [-27, 32], [-18, 32], [-22, 41], [-14, 38], [-14, 50], [-8, 42], [-7, 28]])); }
    if (hs === "yele") hb(D([[-9, 14], [-15, 18], [-12, 22], [-17, 28], [-13, 31], [-17, 39], [-12, 40], [-13, 48], [-6, 45], [0, 50], [7, 45], [14, 49], [13, 41], [18, 40], [14, 32], [19, 28], [13, 23], [16, 17], [9, 13]]));
    if (hs === "kut") hb(S([[8, 14], [11, 24], [11, 39], [0, 40]]));
    if (hs === "topuz") hf(S([[0, 2], [3.5, 2.5], [5.5, 5.5], [5, 10], [2, 13], [0, 13]]), { tone: (a, b) => strand(a, b) + (b < 6 ? 0.7 : -0.4) });
    if (hs === "kuyruk") hf(D([[2, 13], [9, 11], [17, 13], [23, 22], [22, 36], [28, 50], [30, 66], [25, 76], [23, 62], [16, 46], [14, 32], [11, 22]], -1));
    if (hs === "daginik") hb(D([[-9, 16], [-13, 28], [-11, 36], [-7, 40], [7, 40], [12, 37], [13, 28], [9, 16]]));

    OY = 0;
    WIND = 0;
    /* bacaklar */
    const skirt = ["etek", "yirtmac", "kabarik"].includes(k.bottom);
    if (k.bottom === "yirtmac") part(S([[hp, 78], [hp + 5, 110], [hp + 10, 149], [0, 151]]), mix(B, "#0b0812", 0.4), { tone: fold(9) });
    if (!skirt || k.bottom === "yirtmac") {
      const bare = k.bottom === "yirtmac", kl = kneel && !bare; if (kl) { const c2 = k.bottom === "zirhli" ? armor : B, bt = k.bottom === "zirhli" ? armor : lea; part(D([[1, 128], [hp + 3, 128], [hp + 6, 146], [hp + 6, 153], [2, 153]], -1), bt, { tone: () => -1 }); part(D([[0, 84], [hp + 0.6, 78], [hp + 3, 112], [hp + 2, 142], [hp - 1, 150], [2, 150], [1, 120]], -1), c2, { tone: (a, b) => (b > 138 ? 0.8 : 0) }); part(D([[2, 104], [hp + 4, 104], [hp + 3, 128], [hp + 5, 148], [hp + 5, 153], [2, 153], [3, 130]]), bt, { tone: (a, b) => (b === 112 || b === 134 ? -1.4 : 0) }); part(D([[0, 84], [hp + 0.6, 78], [hp + 5, 92], [hp + 5, 106], [hp, 112], [3, 110], [0, 98]]), c2, { tone: (a, b) => (b < 98 ? 0.7 : -0.6) }); }
      const sal = k.bottom === "salvar", col = bare || k.bottom === "sade" ? k.skin : k.bottom === "zirhli" ? armor : B, wide = sal ? 4.5 : 0;
      const zb = k.bottom === "zirhli", nude = k.feet === "yalin", bt = zb ? armor : nude ? k.skin : lea, legTone = (f) => (a, b, u) => (sal ? fold(4)(a, b, u, 0.7) : 0) + (Math.abs(b - 112) < 3 ? 0.6 : 0) + (b > 115 && b < 119 ? -0.8 : 0) + (f > 0 ? -0.55 : 0.1) + (b < 92 ? -0.5 : 0) + (zb && (b === 100 || b === 108 || b === 122) ? -2 : 0), bootTone = (f) => (a, b) => (nude ? 0 : ([124, 139].includes(b) ? -1.6 : 0) + (b < 123 ? 0.7 : 0)) + (f > 0 ? -0.7 : 0);
      const cuff = nude ? 0 : 1;
      if (!kl) {
        const h2 = hp * 0.54, th = hp * (slim ? 0.56 : 0.58), W2 = sal ? 2.8 : 0, tk = slim ? 0 : big ? 1.2 : 0.8, C2 = slim ? [[-h2, 80, -h2 - 1.6, -h2 - 3.4, -h2 - 4.4, 0], [h2, 80, h2 + 5.6, h2 + 8.6, h2 + 10.6, -2.4]] : [[-h2, 80, -h2 - 3, -h2 - 5.6, -h2 - 7, 0], [h2, 80, h2 + 6, h2 + 9.4, h2 + 11.4, -2.4]];
        [1, 0].forEach((i) => { const [x0, , xk, xc, xa, dy] = C2[i], f = i ? 1 : -1, fat = i ? 1.17 : 1, tube2 = (q) => tube(q.map(([a, b, w]) => [a, b, w * fat]));
          part(tube2([[x0, 78, th], [(x0 * 2 + xk) / 3, 88, th + 0.5 + W2 * 0.5], [(x0 + xk * 2) / 3, 100, th - 0.6 + W2], [xk, 111 + dy, 3.7 + W2 + tk], [xc, 121 + dy, 4 + W2 * 1.3 + tk], [(xc + xa) / 2, 131 + dy, 3 + W2 + tk], [xa, (nude ? 144 : 140) + dy, 2.3 + W2 * 0.5 + tk * 0.6]]), col, { fall: 0.3, open: nude, tone: legTone(f) });
          if (cuff) part(tube2([[xk + (xc - xk) * 0.45, 115 + dy, 5.4 + tk], [xc, 122 + dy, 5 + tk], [(xc + xa) / 2, 131 + dy, 4.1 + tk], [xa, 140 + dy, 3.4 + tk], [xa, 146 + dy, 3.6 + tk]]), bt, { tone: bootTone(f) });
          part(D([[xa - (2.6 + cuff + tk) * fat, 141 + dy], [xa + (2.4 + cuff * 0.8 + tk) * fat, 141 + dy], [xa + 4.4 + tk, 146 + dy], [xa + (i ? 13 : 9.6), 150 + dy], [xa + (i ? 13.4 : 10), 153.4 + dy], [xa - (3 + cuff + tk) * fat, 153.4 + dy], [xa - (3.2 + cuff + tk) * fat, 149 + dy]]), bt, { tone: (q, y2) => bootTone(f)(q, y2) + (cuff && y2 > 151 + dy ? -1.4 : 0) + (nude && y2 > 150 + dy ? -0.6 : 0) });
          if (cuff) { put(CX + xc - 1, 121 + dy, metal[4]); put(CX + xc, 121 + dy, metal[5]); }
        });
      }
    } else [-1, 1].forEach((f) => part(D(f > 0 ? [[1, 146], [6, 146], [13, 150], [13, 152], [1, 152]] : [[-7, 146], [-2, 146], [2, 150], [2, 153], [-7, 153]]), k.feet === "yalin" ? k.skin : lea));

    /* kollar */
    const armC = k.sleeve === "ciplak" ? k.skin : k.sleeve === "zirhli" ? armor : coat ? C : T, aw = big ? 3.4 : slim ? 0 : 1.2, bo = slim ? 0.6 : 3.4, DA = (p, f = 1) => D(p.map(([d, y]) => [(f > 0 ? s + (d - s) * 1.16 : d) + bo * Math.max(0, Math.min(1, (y - 47) / 30)), y]), f), handC = k.hands === "ciplak" ? k.skin : lea;
    const akimbo = slim && k.sleeve !== "genis" && k.item !== "kalkan" && !["kisa"].includes(cl), slimW = slim ? -0.9 : 0;
    const drawHand = (f) => { const w = WIND; WIND = 0; part(DA([[s - 0.4, 80.6], [s + 3.6 + aw * 0.3, 80.6], [s + 4.4, 85], [s + 3.6, 90], [s + 1.6, 92], [s - 0.2, 90.6], [s - 1.8, 87], [s - 1.4, 84]], f), handC, { fall: 0, tone: (a, b) => (b > 86 && (a & 1) ? -0.8 : 0) }); WIND = w; };
    const armTone = (f, dy = 0) => (a, b) => (f > 0 ? -0.9 : 0.3) + (k.sleeve === "ciplak" ? (Math.abs(b - 52) < 4 ? 0.5 : Math.abs(b - 64 - dy) < 2 ? -0.7 : 0) : [62, 65, 68].includes(b) ? -1 : 0) + (k.sleeve === "zirhli" && (b === 58 || b === 72) ? -2 : 0);
    const puffed = (f) => { if (k.sleeve === "kabarik" && !coat) part(DA([[s - 6.4, 47], [s - 4, 42.4], [s + 1.6, 41.6], [s + 6, 45], [s + 7, 51], [s + 5.4, 57], [s + 1, 59.6], [s - 3.6, 57]], f), T, { tone: (a, b, u, v) => fold(4, 0.8)(a, b, u, 0.8) + (b > 56 ? -1 : 0) + (f > 0 ? -0.6 : 0.2) }); };
    const drawArm = (f) => {
      const w0 = WIND; WIND = 0;
      if (f > 0 && akimbo) { // uzak kol: el belde
        const ex = (s + 9) / 0.8, hx2 = hp + 1.4;
        part(D([[hx2 - 2, 76], [hx2 + 3, 75], [hx2 + 3.4, 79], [hx2 + 1, 84], [hx2 - 3, 83]]), handC, { fall: 0, tone: () => -0.4 });
        part(D([[s - 6, 45], [s - 1, 43.4], [s + 2.6 + aw, 46.4], [s + 6 + aw, 55], [ex + 1.6 + aw * 0.6, 65], [ex + 0.6, 68.6], [ex - 3, 70], [ex - 5.6 - aw * 0.4, 65.6], [s - 2.4, 55]]), armC, { fall: 0.3, tone: armTone(1) });
        part(D([[ex + 1.4, 64.6], [ex + 1.4, 68], [hx2 + 3.6, 79], [hx2 + 0.6, 75.4], [ex - 5, 64.4 - aw * 0.3]]), k.hands === "ciplak" ? armC : lea, { fall: 0.2, tone: (a, b) => -0.7 });
        puffed(1); WIND = w0; return;
      }
      drawHand(f);
      part(DA([[s - 6, 45], [s - 1, 43.2], [s + 2 + aw * 0.4, 46], [s + 3 + aw + slimW, 54], [s + 3.8 + aw * 0.7 + slimW, 63], [s + 5 + aw * 0.8 + slimW, 70], [s + 3.6 + aw * 0.2, 82], [s, 82], [s - 0.8 - slimW, 70], [s - 1.6 - slimW, 63], [s - 3.4, 55]], f), armC, { fall: 0.3, open: k.sleeve === "ciplak" && k.hands === "ciplak", tone: armTone(f) });
      if (k.sleeve === "genis" && !coat) { const p = DA([[s - 1, 58], [s + 3.6, 58], [s + 8, 76], [s + 10, 86], [s + 3, 90], [s - 4, 86], [s - 2, 72]], f); part(p, T, { tone: fold(4) }); if (trim || k.top === "kaftan") hem(p, k.metalColor); }
      puffed(f);
      if (k.hands === "eldiven") part(DA([[s - 2.6, 70], [s + 6 + aw * 0.5, 70], [s + 4.6, 84], [s - 1.2, 84]], f), lea, { tone: (a, b) => (b === 73 || b === 80 ? -1.4 : b === 72 ? 1 : 0) });
      if (k.hands === "kurk") part(DA([[s - 3, 71], [s, 69], [s + 3, 70], [s + 6, 69], [s + 7, 73], [s + 5, 76], [s + 6, 79], [s + 2, 80], [s - 3, 79], [s - 2, 75]], f), mix(lea, "#6d6470", 0.3), { tone: (a, b) => (hash(a * 5 + b * 3) - 0.5) * 2.4 });
      WIND = w0;
    };
    if (!free) drawArm(1); WIND = 1;

    OY = headY;
    /* boyun ve gövde */
    { const oy = OY, md = MODE; OY = headY - 4; MODE = 1;
      part(D(slim ? [[-3.4, 31], [2, 31], [1.8, 37], [2.2, 41], [4.6, 43.6], [8, 46], [0, 50], [-9, 46], [-5.6, 43], [-4, 39]] : [[-4.8, 31], [2.8, 31], [2.6, 37], [3.2, 41], [6.4, 43.4], [11, 46], [0, 50], [-12, 45.6], [-7.4, 42.4], [-5.4, 38]]), k.skin, { fall: 0, flat: 1, tone: (a, b) => { const d = a + 0.5 - CX; return (b < 40 && d > -2.4 - (40 - b) * 0.1 ? -1.5 : b < 42 && d > 0 ? -1 : 0.2) + (Math.abs(d - (-3 + (b - 34) * 0.42)) < 0.6 && b > 38 && b < 46 ? -0.8 : 0); } });
      OY = oy; MODE = md; }
    OY = 0;
    const torso = [[3, 45], [6, 43.8], [s - 4, 43.4], [s - 0.8, 45.6], [s - 1.4, 51], [s - 2.4, 57], [wa + 0.5, 63.4], [wa, 67.5], [hp - 1.8, 74], [hp, 80], [hp + 0.2, 87], [0, 90]], front = slim ? torso.map(([d, y]) => [y > 49 && y < 59 ? d + 2 : d, y]) : torso;
    const nearArm = () => { if (!both) drawArm(-1); };
    const bare = k.top === "ciplak" || k.top === "korse", bodyC = bare ? k.skin : k.top === "zirh" ? armor : T;
    part([...D(front), ...D(torso, -1).reverse()], bodyC, { fall: 0.3, tone: (a, b, u) => { const d = a + 0.5 - CX, q = Math.abs(d); let t = 0; if (bare || k.top === "zirh") { if (!slim) { if (b > 54 && b < 57 && q < s - 3) t -= 1.2; if (b > 48 && b < 54 && q > 1 && q < s - 4) t += 0.5; if (q < 1 && b > 47) t -= 0.9; if (k.top !== "zirh" && [61, 66, 71].includes(b) && q < 5.5) t -= 0.8; if (big && q > 4.6 && q < 5.6 && b > 57 && b < 74) t -= 0.7; } } else t += fold(5, 0.6)(a, b, u, 0.4); if (slim && b > 56 && b < 60) t -= 0.7 * (1 - Math.min(1, Math.abs(q - 4) / 5)); if (slim && b > 50 && b < 55 && q > 2 && q < 8) t += 0.45; return t; } });
    const dot = (d, y, i = 4) => { put(CX + d, y, metal[i]); put(CX + d, y + 1, metal[1]); };
    const collarUp = (c) => part(S([[3.8, 36], [5, 37], [5.6, 45], [0, 47]]), c, { hole: S([[2.4, 35], [2, 39.5], [0, 40.5]]), tone: () => 0.3 });
    const tr = ramp(T);
    switch (k.top) {
      case "ceket": for (let y = 48; y < 80; y += 5) { dot(-4, y); dot(3, y); line(CX - 3, y, CX + 2, y, tr[1]); } line(CX + 4, 45, CX + 4, 85, tr[0]); collarUp(T); line(CX - 7, 45, CX + 1, 52, tr[5]); line(CX - 7, 46, CX + 1, 53, tr[0]); break;
      case "kravat": { const tie = ramp(k.liningColor); [-1, 1].forEach((f) => part(D([[0.6, 40], [4, 38], [6, 45], [2.4, 48]], f), T, { tone: () => 0.6 })); for (let y = 45; y < 74; y++) { const w = y < 47 ? 2 : y > 70 ? 74 - y : 1 + (y > 58 ? 1 : 0); for (let d = -w; d < w; d++) put(CX + d, y, y === 47 ? tie[1] : tie[d < 0 ? 4 : 2]); } break; }
      case "kaftan": collarUp(T); for (let y = 38; y < 84; y += 1) { const m = y % 6; if (m === 0) { put(CX - 1, y, metal[4]); put(CX, y, metal[4]); } else if (m === 1 || m === 5) { put(CX - 2, y, metal[3]); put(CX + 1, y, metal[3]); } else if (m === 3) { put(CX - 3, y, metal[3]); put(CX + 2, y, metal[3]); put(CX - 1, y, metal[2]); put(CX, y, metal[2]); } else { put(CX - 3, y, metal[2]); put(CX + 2, y, metal[2]); } } for (let i = 0; i < s - 4; i++) { const y = 47 + Math.round(Math.abs(Math.sin(i * 0.9)) * 3); put(CX - 4 - i, y, metal[3]); put(CX + 3 + i, y, metal[3]); } break;
      case "sarinma": [[0, 1], [5, 1], [10, 1]].forEach(([o]) => { line(CX - s + 2, 48 + o, CX + wa - 1, 64 + o, tr[0]); line(CX - s + 2, 49 + o, CX + wa - 1, 65 + o, tr[5]); }); [[0], [5]].forEach(([o]) => { line(CX + s - 3, 48 + o, CX + 2, 56 + o, tr[1]); line(CX + s - 3, 49 + o, CX + 2, 57 + o, tr[4]); }); part(S([[6, 40], [s - 1, 44], [s - 2, 50], [0, 54]]), T, { tone: (a, b) => ((b + Math.round(Math.abs(a - CX) * 0.35)) % 4 === 0 ? -1.7 : 0.4) }); break;
      case "korse": { const p = S([[0, 55], [3.5, 51.5], [s - 2, 52], [s - 1.7, 57], [wa + 0.8, 63], [wa, 70], [hp - 1, 77], [0, 84]]); part(p, T, { tone: (a, b) => ([3, 7].includes(Math.floor(Math.abs(a + 0.5 - CX))) ? -1 : 0.1) + (b < 57 ? 0.7 : 0) }); for (let y = 59; y < 78; y += 3) { put(CX - 2, y, metal[4]); put(CX + 1, y, metal[4]); put(CX - 1, y + 1, metal[3]); put(CX, y + 1, metal[3]); } for (let d = 0; d < s - 2; d++) { const y = d < 4 ? 55 - d : 52; put(CX + d, y, metal[d % 3 ? 3 : 5]); put(CX - 1 - d, y, metal[d % 3 ? 3 : 5]); } break; }
      case "yelek": { part(S([[0, 60], [3, 44], [s - 5, 43], [s - 2, 47], [s - 1.6, 56], [wa + 1.2, 64], [hp + 0.6, 80], [0, 84]]), lea, { tone: (a, b) => (hash(a * 9 + b) > 0.88 ? -0.8 : 0) + (b % 9 === 0 ? -0.7 : 0) }); for (let y = 62; y < 80; y += 4) dot(0, y); line(CX - 3, 45, CX - 1, 60, ramp(lea)[5]); line(CX + 3, 45, CX + 1, 60, ramp(lea)[1]); break; }
      case "zirh": { const a = ramp(armor); [64, 69, 74, 80].forEach((y) => { line(CX - hp, y, CX, y + 3, a[0]); line(CX + hp - 1, y, CX, y + 3, a[0]); line(CX - hp + 1, y + 1, CX, y + 4, a[4]); }); part(S([[4.4, 37], [6, 45], [0, 48]]), armor, { hole: S([[2, 36], [0, 39]]) }); line(CX - 5, 49, CX - 7, 54, a[5]); put(CX - 1, 51, metal[5]); put(CX, 51, metal[4]); put(CX - 1, 52, metal[3]); put(CX, 52, metal[2]); break; }
      case "ciplak": if (slim) { part([...D([[0, 50.4], [s - 1, 49.6], [s + 0.8, 53], [s - 0.8, 57.6], [0, 59.4]]), ...D([[0, 59.4], [s - 1.6, 58], [s - 1.2, 50]], -1)], T, { tone: (a, b) => (b % 3 === 0 ? -1 : 0.3) }); } put(CX - 1, 73, skin[1]); break;
      default: line(CX - 4, 44, CX - 1, 55, tr[0]); line(CX + 3, 44, CX, 55, tr[0]); for (let y = 44; y < 54; y++) for (let d = -3; d < 3; d++) if (Math.abs(d + 0.5) < (54 - y) * 0.36) put(CX + d, y, y < 47 ? skin[2] : skin[3]); put(CX - 1, 49, metal[4]); put(CX, 50, metal[4]); put(CX - 1, 51, metal[4]); if (cl === "kisa") collarUp(T);
    }

    if (k.bottom === "sade") part([...D([[0, 73.8], [wa + 1.8, 73.4], [hp + 2.4, 79], [hp + (slim ? 5.2 : 4.4), 93], [1.6, 95], [0, 90]]), ...D([[1.2, 95], [hp + 2, 93], [hp + 0.8, 79], [wa + 1.8, 73.4]], -1)], B, { tone: () => -0.2 });
    if (!skirt) nearArm();
    /* etek */
    if (skirt) {
      const puff = k.bottom === "kabarik", p = k.bottom === "yirtmac" ? D([[-wa - 0.6, 70], [wa + 0.6, 70], [hp + 0.6, 80], [3, 94], [0, 116], [-1, 146], [-hp - 9, 148], [-hp - 5, 112], [-hp - 1, 84]]) : S([[wa + 0.4, 70], [hp + (puff ? 6 : 1), 80], [hp + (puff ? 13 : 5), 108], [hp + (puff ? 18 : 10), 148], [0, 150.5]]);
      part(p, B, { tone: fold(puff ? 11 : 8, 1.05, 1.4), fall: 0.6 }); if (trim || k.top === "kaftan") hem(p, k.metalColor, (a, b) => b > 112);
      if (k.top === "kaftan" && k.bottom !== "yirtmac") for (let y = 74; y < 145; y++) { line(CX - 4, y, CX + 3, y, mix(k.topColor, "#0b0812", 0.12)); put(CX - 4, y, metal[2]); put(CX + 3, y, metal[1]); const m = y % 8; if (m < 5) { put(CX - 1 - m / 2, y, metal[3]); put(CX + m / 2, y, metal[3]); } }
    }
    if (k.bottom === "zirhli") [-1, 1].forEach((f) => part(D([[1, 80], [hp + 2, 78], [hp + 3, 90], [hp - 2, 96], [2, 90]], f), armor, { tone: (a, b) => (b === 86 ? -1.6 : 0) }));

    if (skirt) nearArm();
    /* kemer */
    const bd = (y, h, c) => part(S([[wa + 1.6, y], [wa + 2, y + h], [0, y + h + 1], [0, y + 0.6]]), c, { flat: 1 });
    if (k.belt === "deri" || k.belt === "capraz") { bd(70, 4.4, lea); if (k.belt === "capraz") { part([[CX - wa - 1, 73], [CX - wa + 2, 73], [CX + hp + 3, 85], [CX + hp + 1, 89]], lea, { flat: 1 }); part(D([[hp - 1, 84], [hp + 5, 84], [hp + 5, 91], [hp - 1, 91]]), lea); put(CX + hp + 1, 87, metal[4]); } part([[CX - 3, 69], [CX + 3, 69], [CX + 3, 76], [CX - 3, 76]], k.metalColor, { flat: 1, tone: () => 0.8 }); put(CX - 1, 72, ink); put(CX, 72, ink); put(CX - 1, 73, ink); put(CX, 73, ink); }
    if (k.belt === "isleme") { bd(68, 6, k.metalColor); for (let d = -Math.floor(wa); d < wa; d += 3) { put(CX + d, 71, metal[1]); put(CX + d + 1, 70, metal[5]); put(CX + d + 1, 72, metal[1]); } }

    /* palto önü, omuz pelerini, atkı */
    if (coat) { [-1, 1].forEach((f) => { part(D([[3.6, 41], [s - 3, 43], [s - 0.8, 52], [wa + 3, 66], [hp + 4, 84], [hp + 9, 118], [hp + 10, 140], [hp + 4, 138], [hp - 0.5, 100], [wa - 2.4, 72], [4.6, 58]], f), C, { tone: fold(3, 0.8) }); part(D([[3, 39], [6.6, 38], [8.6, 47], [6, 60], [4, 56]], f), mix(C, "#8a8496", 0.1), { tone: () => (f < 0 ? 0.6 : 0) }); }); }
    if (cl === "kisa") { const p = S([[4, 41], [s - 1, 42.4], [s + 4, 49], [s + 7, 63], [s + 2, 65], [s - 4, 64], [0, 66]]); part(p, C, { tone: fold(8, 1) }); for (let y = 45; y < 64; y += 4) { put(CX - 1, y, metal[4]); put(CX - 1, y + 1, metal[1]); } if (trim) hem(p, k.metalColor); if (k.top !== "kaftan") collarUp(k.liningColor); part(D([[2, 40], [5.4, 36], [7, 44], [3, 47]], -1), C); part(D([[2, 40], [5.4, 36], [7, 44], [3, 47]]), C); }
    if (cl === "uzun" || cl === "yirtik" || cl === "yaka") { [-1, 1].forEach((f) => part(D([[4, 40], [7, 40], [s + 1, 44], [s + 1.6, 50], [s - 5, 47]], f), C, { tone: () => 0.3 })); if (!["kaftan", "sarinma"].includes(k.top)) { line(CX - 5, 46, CX, 49, metal[3]); line(CX + 4, 46, CX, 49, metal[2]); put(CX - 1, 49, metal[5]); put(CX, 50, metal[2]); } }
    if (cl === "sal" || (cl === "kapuson")) { const c2 = C; part(S([[5, 37], [9, 40], [s + 2, 45], [s, 52], [6, 56], [0, 57]]), c2, { hole: cl === "kapuson" ? S([[4, 36], [3, 42], [0, 45]]) : S([[2.6, 35], [0, 38]]), tone: (a, b) => { const q = (b + Math.round(Math.abs(a - CX) * 0.45)) % 5; return q === 0 ? -1.8 : q === 1 ? 0.9 : 0; } }); if (cl === "sal") part(D([[1, 54], [7, 53], [9, 72], [7, 90], [6, 86], [4, 92], [3, 84], [1, 86], [3, 70]]), c2, { tone: fold(3) }); }

    if (cl === "yaka") { const cw = (f) => D([[3, 47], [6, 44], [9, 33], [13.5, 26], [14, 34], [s + 1, 45], [s - 3, 49]], f); part(cw(1), k.liningColor, { tone: () => -0.8 }); part(cw(-1), C, { tone: fold(3, 0.8) }); line(CX - 13, 28, CX - 7, 44, metal[3]); }
    /* omuzluk */
    if (k.shoulder !== "yok") [1, -1].forEach((f) => {
      if (k.shoulder === "tek" && f > 0) return;
      if (k.shoulder === "kurk") return part(D([[4, 41], [6, 38.5], [9, 40.5], [12, 39], [s + 1, 41.5], [s + 5, 41], [s + 5, 46], [s + 8, 49], [s + 4, 51], [s + 4, 55], [s, 52], [s - 3, 54], [s - 5, 50], [6, 51], [5, 46]], f), mix(C, "#7c7280", 0.42), { tone: (a, b) => (hash(a * 7 + b * 2.3) - 0.5) * 2.8 });
      const a = ramp(armor); part(D([[s - 6, 49], [s + 5.4, 48], [s + 6.6, 58], [s + 3, 61], [s - 2, 58]], f), armor); part(D([[s - 7, 47], [s - 4, 42], [s + 2, 41], [s + 6.6, 46], [s + 8, 52], [s + 1, 53], [s - 5, 51]], f), armor, { tone: (q, b) => (b < 45 ? 1 : 0) }); line(CX + f * (s - 5), 50, CX + f * (s + 6), 51, a[5]); put(CX + f * (s - 3), 47, a[1]); put(CX + f * (s + 4), 49, a[1]);
      if (k.shoulder === "tek") { part(D([[s - 7, 50], [s + 7.6, 49], [s + 9.4, 60], [s + 5, 65], [s - 1, 62]], f), armor, { tone: (q, b) => (b === 56 ? -1.5 : 0) }); part(D([[s - 8.6, 48], [s - 6, 41], [s, 38.6], [s + 7, 42], [s + 10, 51], [s + 2, 54], [s - 6, 52]], f), armor, { tone: (q, b) => (b < 44 ? 1.2 : 0) }); part(D([[s - 8, 42], [s - 9, 34], [s - 6, 33.4], [s - 2, 40]], f), armor); line(CX + f * (s - 6), 51, CX + f * (s + 9), 52, metal[4]); [[s - 3, 45], [s + 2, 43], [s + 6, 47]].forEach(([d, y]) => { put(CX + f * d, y, metal[5]); put(CX + f * d, y + 1, a[0]); }); }
      if (k.shoulder === "dikenli") [[s - 3, 34, s - 5], [s + 3, 33, s + 1], [s + 8, 38, s + 5]].forEach(([tx, ty, b]) => part(D([[b, 44], [tx, ty], [b + 4, 45]], f), armor));
    });
    if (x.has("kolye")) { for (let i = 0; i < 12; i++) { put(CX - 6 + i * 0.4, 45 + i, metal[4]); put(CX + 5 - i * 0.4, 45 + i, metal[3]); } for (let i = 0; i < 5; i++) { put(CX - 5 + i, 57 + i, metal[4]); put(CX + 4 - i, 57 + i, metal[3]); } line(CX - 5, 57, CX + 4, 57, metal[5]); put(CX - 1, 59, "#b8323a"); put(CX, 59, "#7a1c22"); }

    OY = headY;
    /* baş */
    MODE = 2;
    // Yüz elle çizilmiş piksel haritasıdır: sütun 0 = merkezden -8
    const m = MOODS[mood] ? mood : "sakin", map = slim ? FACE_F : FACE_M, eye = ramp(k.eyeColor), glow = x.has("isilti"), LD = mix("#160c14", k.hairColor, 0.12);
    const br = lum(k.hairColor) > 0.6 ? mix(k.hairColor, "#5a4030", 0.6) : mix(k.hairColor, "#0b0812", 0.35), lipD = mix(k.skin, slim ? "#7a1a28" : "#5e2424", slim ? 0.82 : 0.62), lipL = mix(k.skin, slim ? "#c23a48" : "#a8524e", slim ? 0.72 : 0.42), pink = (q) => mix(k.skin, "#e0505c", q);
    const tone = { o: skin[0], D: skin[1], d: skin[2], s: skin[3], l: skin[4], h: skin[5], L: LD, w: glow ? "#eaf3ff" : mix("#d9ccd0", k.skin, 0.25), v: glow ? "#c4dcff" : mix("#b9a9b4", k.skin, 0.4), i: glow ? "#ffffff" : eye[1], j: glow ? "#ffffff" : eye[3], k: glow ? "#b4d2ff" : eye[5], x: glow ? "#ffffff" : mix(eye[5], "#ffffff", 0.35), b: br, m: lipD, n: lipL, p: pink(0.2), M: "#3c0c14", r: pink(0.27), P: glow ? "#ffffff" : mix(eye[1], "#08040a", 0.7), q: pink(0.42), t: "#d8c8c4" };
    const pix = (c, y, ch) => put(CX - 8 + c, y, tone[ch]), row = (y, c, str) => [...str].forEach((ch, i) => ch !== "." && pix(c + i, y, ch));
    map.forEach((r, i) => row(15 + i, 0, r));
    if (x.has("elf")) part(D([[-5, 25], [-8, 22.6], [-17, 16.6], [-12, 27], [-6, 30]]), k.skin, { tone: (q, b2) => (b2 > 25 ? -1 : 0.3) }); else part(D([[-8.4, 23.4], [-5.4, 23], [-5.4, 28], [-6.6, 30], [-8.2, 28.6]]), k.skin, { tone: () => -0.4 });
    const sleepy = m === "utangac" || m === "uzgun", big3 = m === "saskin", N0 = slim ? 3 : 4;
    if (F.blink) { row(23, 4, "lllllllllll"); row(24, 4, "lllllllllll"); row(25, 4, "LLLLLllLLLL"); row(26, 5, "sss"); row(26, 12, "ss"); }
    else if (sleepy) { row(23, 3, "ssssssllssss"); row(24, 4, "LLLLLllLLLL"); }
    else if (big3) { row(22, 4, "LLLLLllLLLL"); row(23, 4, "wPiwlllwPiL"); }
    const wide = [4, 5, 6, 7, 8, 11, 12, 13, 14], bm = { sakin: [0, 0, 0, 0, 0, 0, 0, 0, 0], mutlu: [0, -1, -1, -1, 0, 0, -1, -1, 0], utangac: [1, 0, 0, -1, -1, -1, -1, 0, 1], kizgin: [-2, -1, -1, 0, 1, 1, 0, -1, -2], uzgun: [1, 1, 0, -1, -2, -2, -1, 0, 1], saskin: [-1, -2, -2, -2, -1, -1, -2, -2, -1] }[m];
    const BR = wide.map((c, i) => [c, 21 + bm[i]]); if (!slim) wide.forEach((c, i) => [5, 6, 7, 8, 11, 12, 13].includes(c) && BR.push([c, 20 + bm[i]])); if (slim) BR.shift();
    const brows = () => { const md = MODE, o2 = OY; MODE = 2; OY = headY; BR.forEach(([c, y]) => pix(c, y, "b")); MODE = md; OY = o2; };
    BR.forEach(([c, y]) => pix(c, y, "b"));
    if (m === "utangac" || m === "mutlu") { const q = m === "utangac" ? "q" : "p"; row(27, 4, q + q + q); row(27, 12, q + q); if (m === "utangac") row(28, 5, "pp"); }
    const my = 31, mc = 9;
    if (F.mouth) { row(my - 1, mc - 1, "mmmm"); row(my, mc - 1, F.mouth > 1 ? "mttm" : ".MM."); row(my + 1, mc, F.mouth > 1 ? "MM" : "nn"); }
    else if (big3) { row(my - 1, mc, "MM"); row(my, mc - 1, "sMMs"); row(my + 1, mc, "nn"); }
    else if (m === "mutlu" || m === "utangac") { pix(mc - 1, my - 1, "m"); pix(mc + 3, my - 1, "m"); }
    else if (m === "uzgun") { pix(mc, my, "s"); row(my, mc, "mm"); pix(mc - 1, my + 1, "d"); }
    if (F.tear !== undefined) [0, 4].forEach((q) => { const ty = 26 + ((F.tear + q) % 6); [[6, 0], [12, 1]].forEach(([c, o]) => { put(CX - 8 + c, ty + o, "#cfe8ff"); put(CX - 8 + c, ty + 1 + o, "#7fb2e8"); }); });
    if (x.has("dovme")) { ["26", "27", "28", "29"].forEach((y) => put(CX - 2, +y, "#33265c")); put(CX - 3, 28, "#33265c"); put(CX + 1, 17, "#33265c"); put(CX + 1, 18, "#33265c"); put(CX, 19, "#33265c"); put(CX + 2, 19, "#33265c"); put(CX + 1, 20, "#33265c"); }
    if (x.has("yara")) [[-1, 18], [-1, 19], [-2, 20], [-2, 21], [-3, 26], [-3, 27], [-3, 28], [-4, 29], [-4, 30]].forEach(([d, y]) => put(CX + d, y, mix(k.skin, "#94303a", 0.75)));
    if (x.has("bant")) { line(CX - 8, 26, CX + 6, 19, LD); part(D([[-4.2, 22], [2, 21.4], [2.2, 26.6], [0, 28.8], [-3.2, 27.6]]), "#2a2530"); }
    if (k.beard === "kirli") for (let y = 27; y < 34; y++) for (let d = -7; d < 7; d++) { const c = at(CX + d, y); if ((d + y) % 2 === 0 && skin.includes(c) && c !== skin[0] && (y > my || d < -2 || (y === my - 1 && d < 4))) put(CX + d, y, mix(c, k.hairColor, 0.17)); }
    if (["biyik", "sakal", "uzun"].includes(k.beard)) [[7, my], [8, my - 1], [9, my - 1], [10, my - 1], [11, my - 1], [12, my], [10, my - 2], [11, my - 2]].forEach(([c, y], i) => put(CX - 8 + c, y, hr[i < 4 ? 4 : i > 6 ? 3 : 2]));
    if (k.beard === "sakal" || k.beard === "uzun") hf(D([[-6.6, 23], [-6.4, 31], ...(k.beard === "uzun" ? [[-6, 42], [-3, 53], [1, 60], [5.8, 52], [8.2, 41]] : [[-4, 37], [0.6, 41], [5.8, 37]]), [6.6, 30], [6.4, 27.6]]), { hole: D([[-4.6, 22], [-3.8, 27.4], [-1, 29], [-0.6, 33], [4.8, 33], [5.2, 29], [7.8, 27], [7.8, 22]]), tone: (a, b) => (hash(a * 3.1 + Math.floor(b / 5)) - 0.5) * 1.8 });
    if (x.has("pece")) { part(D([[-6.4, 26], [6.8, 26], [6.2, 32], [4.8, 40], [0, 46], [-4, 39], [-6, 32]]), "#2a2438", { tone: fold(5) }); line(CX - 6, 26, CX + 4, 26, metal[4]); for (let d = -5; d < 5; d += 3) put(CX + d, 27, metal[5]); }
    MODE = 0;

    /* ön saç */
    const long = (outer, inn, yb, o) => hf(S([[-2, 8], [2.6, 8.9], [6.6, 11.2], [9.2, 15], [9.8, 21], [outer, 42], [outer, yb - 3], [outer - 2, yb], [inn, yb - 4], [inn - 0.4, 44], [7.6, 30], [7, 23], [4, 18], [0, 15.6]]), o);
    switch (hs) {
      case "kisa": hf(D([[-8.6, 26], [-9.4, 19], [-8.8, 14], [-7.2, 10.6], [-4.6, 8.4], [-1, 7.6], [3, 8.6], [7, 11.2], [9.8, 15], [10.4, 19], [9, 27], [7.6, 25], [7, 19], [4, 16.6], [0, 18.4], [-4, 17.4], [-7, 20], [-7.4, 26]])); break;
      case "daginik": hf(D([[-10, 33], [-13.5, 28], [-10.5, 26], [-15, 20], [-11, 19], [-13, 12], [-8, 13], [-7, 7.5], [-2, 10], [2, 6], [6, 10], [12, 8], [11, 14], [15, 16], [11.4, 20], [15, 26], [11, 27], [12, 34], [8, 30], [7.4, 22], [5, 24.6], [3, 18.4], [0, 23.4], [-2, 18.6], [-5, 24], [-6.4, 19.4], [-7.6, 27]])); break;
      case "savrulan": hf(D([[-9.6, 34], [-12, 26], [-10.4, 16], [-8.2, 11.4], [-5, 8.8], [-1, 7.8], [3.4, 8.9], [7.2, 11.2], [9.6, 15], [10.2, 20], [12, 27], [10, 35], [8.4, 29], [8, 22], [5, 17.4], [1, 16.4], [-2, 19.6], [-3, 25], [-5, 21], [-6.4, 28], [-7.4, 24]])); break;
      case "yele": hf(D([[-8.4, 24], [-12, 21], [-10, 17], [-13, 12], [-8, 12], [-9, 6], [-3, 9], [0, 4], [4, 9], [10, 6], [9, 12], [14, 13], [11, 18], [13, 23], [8, 24], [7, 19], [3, 16.4], [-3, 16.4], [-7, 19]])); break;
      case "kut": hf(S([[0, 8], [4, 8.8], [7.8, 11.4], [10, 16], [10.6, 24], [11.4, 37], [9, 39], [7.6, 37], [7.2, 23.6], [4, 22.4], [0, 22.8]])); break;
      case "uzun": long(10.6, 6, 80); break;
      case "dalgali": long(12.6, 6.4, 82, { wave: wav(1.3, 0.3) }); break;
      case "bukle": hf(S([[0, 7.8], [4, 8.6], [8, 11.4], [10.6, 16], [12, 25], [15, 42], [14, 58], [10, 62], [7.4, 54], [8.6, 42], [7.6, 30], [7, 22], [4, 17.6], [0, 16]]), { wave: wav(1.6, 0.75), tone: (a, b) => strand(a, b) + (Math.sin(b * 0.85 + a * 0.9) > 0.55 ? -1.5 : Math.sin(b * 0.85 + a * 0.9) < -0.6 ? 0.8 : 0) }); [[-2, 17], [-3, 18], [-3, 19], [-2, 20]].forEach(([d, y]) => put(CX + d, y, hr[1])); break;
      case "topuz": hf(S([[0, 8.6], [3.6, 9.4], [7, 11.8], [9.2, 15.6], [9.4, 23], [8, 28], [7, 21], [4, 17], [0, 16]])); [-1, 1].forEach((f) => line(CX + f * 8, 27, CX + f * 7.5, 42, hr[2])); break;
      case "orgu": hf(D([[-8.6, 27], [-9.8, 19], [-9, 14], [-7.2, 10.6], [-4.6, 8.4], [-1, 7.6], [3, 8.6], [7, 11.2], [9.8, 15], [10.4, 24], [10, 38], [6.6, 36], [7.2, 23], [2, 17.6], [-4, 16.6], [-7, 20], [-7.6, 27]])); for (let i = 0; i < 9; i++) part(D([[4.6 + i * 0.1, 37 + i * 5], [8, 35 + i * 5], [11.4 - i * 0.2, 37 + i * 5], [10.6 - i * 0.3, 42 + i * 5], [7.6, 44 + i * 5], [5, 42 + i * 5]]), k.hairColor, { tone: (a, b, u) => (i % 2 ? 0.3 : -0.4) }); part(D([[6, 81], [9, 81], [10, 90], [7.4, 94], [5.4, 89]]), k.hairColor); line(CX + 6, 81, CX + 9, 81, metal[4]); break;
      case "kuyruk": hf(D([[-8.8, 30], [-9.8, 19], [-9, 14], [-7.2, 10.6], [-4.6, 8.4], [-1, 7.6], [3, 8.6], [7, 11.2], [9.6, 15], [10, 22], [8.8, 29], [7.6, 25], [6.8, 19], [1, 16.8], [-3, 21], [-5, 18.4], [-7, 23], [-7.6, 32]])); break;
      default: for (let y = 14; y < 20; y++) for (let d = -8; d < 8; d++) { const c = at(CX + d, y); if (skin.includes(c) && c !== skin[0] && (d + y) % 2) put(CX + d, y, mix(k.skin, k.hairColor, 0.22)); } put(CX - 4, 16, skin[5]); put(CX - 3, 16, skin[5]);
    }
    if (hs !== "kel" && !["kut"].includes(hs) && k.bangs !== "yok") { const md = MODE; MODE = 2;
      hf(k.bangs === "var" ? D([[-9, 13], [-4, 12.4], [5, 12.6], [7.4, 15], [8, 20], [7.6, 25], [6.6, 21.4], [5.6, 19], [4.2, 21.8], [1, 19], [-0.6, 22.8], [-1.8, 19.4], [-3.6, 22.4], [-4.8, 20], [-6.2, 28.4], [-8.4, 22]]) : D([[-9, 13], [-4, 12.4], [5, 12.6], [7.4, 15], [8, 20], [7.6, 26], [6.6, 20.6], [5.4, 17.4], [0.8, 18], [-1.8, 19.6], [-4.4, 21.6], [-6, 24.4], [-6.6, 29.6], [-8.4, 22]])); MODE = md; }
    if (!["kapuson"].includes(cl)) brows();
    if (x.has("kupe")) [-1, 1].forEach((f) => { [30, 31, 32, 33, 34].forEach((y, i) => put(CX + (f < 0 ? -9 : 8), y, metal[[2, 4, 5, 3, 2][i]])); });
    if (x.has("duvak")) { const vc = mix(C, "#cfc8bd", lum(C) > 0.5 ? 0 : 0.75); part(S([[0, 8.6], [6, 9.4], [11, 14], [12.4, 27], [s + 1, 46], [s + 2, 60], [s - 4, 60], [9.4, 40], [8.8, 26], [7.4, 18], [0, 14.6]]), vc, { tone: fold(8, 0.9) }); }
    if (cl === "kapuson") part(S([[0, 4.4], [4, 6], [9.6, 11], [12.6, 20], [12.4, 32], [11, 40], [7, 45], [0, 48]]), C, { hole: S([[0, 12.6], [5, 14.6], [8, 20], [8, 31], [6, 38], [3, 42], [0, 43]]), tone: (a, b, u) => fold(5, 0.7)(a, b, u, 0.6) + (b < 14 ? 0.4 : 0) });
    if (x.has("boynuz")) [-1, 1].forEach((f) => part(D([[5, 13], [9, 12], [14, 9], [15, 3], [13, 0.5], [19, 4], [18, 12], [12, 17], [7, 18]], f), "#5c5058", { tone: (a, b) => ((a + b) % 4 === 0 ? -1.4 : 0) }));
    const crown = (c, t) => { const r = ramp(c); [[0, 7 * t], [4.6, 4], [9, 5 * t]].forEach(([d, h2]) => [-1, 1].forEach((f) => { part(D([[d - 2.2, 15], [d, 14 - h2], [d + 2.2, 15]], f), c, { flat: 1, tone: () => 0.6 }); put(CX + f * d - (f < 0 ? 1 : 0), 13 - h2, r[5]); })); part(S([[0, 14.6], [10.6, 13], [10.6, 17.6], [0, 19.2]]), c, { flat: 1, tone: (a, b) => (b < 16 ? 1 : 0) }); for (let d = -9; d < 10; d += 3) if (Math.abs(d) > 1) put(CX + d, 16, r[1]); [[-1, 15, "#e0555c"], [0, 15, "#b02a32"], [-1, 16, "#b02a32"], [0, 16, "#7a1a20"], [-1, 17, "#7a1a20"], [0, 17, "#5a1016"]].forEach(([d, y, q]) => put(CX + d, y, q)); };
    if (x.has("demirtac")) crown("#85849a", 0.8); if (x.has("altintac")) crown("#c9a050", 1);

    OY = 0;
    /* eldeki eşya */
    MODE = 1; const steel = "#9a9dab", wood = "#5d4436", box = (a, b, w, h, c, o) => part([[a, b], [a + w, b], [a + w, b + h], [a, b + h]], c, o), re = () => { MODE = 0; drawHand(-1); MODE = 1; };
    switch (k.item) {
      case "kilic": part([[hx - 3, 96], [hx + 3, 96], [hx + 2.6, 146], [hx, 155], [hx - 2.6, 146]], steel, { fall: 0.2, tone: (a) => (a === hx ? -1.2 : a < hx ? 0.8 : -0.2) }); box(hx - 1.6, 74, 3.4, 22, lea); part([[hx - 8, 93], [hx - 6, 96], [hx + 6, 96], [hx + 8, 93], [hx + 7, 99], [hx - 7, 99]], k.metalColor); box(hx - 2.4, 70, 5, 5, k.metalColor); re(); break;
      case "hancer": part([[hx - 2, 94], [hx + 2, 94], [hx, 112]], steel, { flat: 1 }); box(hx - 4, 91, 8, 3.4, k.metalColor); re(); break;
      case "balta": box(hx - 1.4, 42, 3.2, 92, wood); part([[hx - 1, 44], [hx - 8, 40], [hx - 14, 45], [hx - 15, 56], [hx - 11, 64], [hx - 6, 58], [hx - 1, 57]], steel, { tone: (a) => (a < hx - 11 ? 1.4 : -0.3) }); part([[hx + 2, 47], [hx + 8, 50], [hx + 2, 54]], steel); re(); break;
      case "tirpan": part([[hx + 26, 6], [hx + 33, 5], [hx + 36, 10], [hx + 20, 9], [hx + 2, 13], [hx - 12, 24], [hx - 18, 36], [hx - 16, 20], [hx - 4, 8], [hx + 12, 3]], steel, { fall: 0, tone: (a, b, u) => (b > 12 ? 0.9 : -0.4) }); re(); break;
      case "asa": box(hx - 1.4, 24, 3.2, 128, wood); part([[hx - 6, 14], [hx - 3, 22], [hx - 2, 27], [hx + 2, 27], [hx + 3, 22], [hx + 6, 14], [hx + 7, 22], [hx + 3, 31], [hx - 3, 31], [hx - 7, 22]], k.metalColor); { const g = ramp(k.eyeColor); for (let y = -5; y < 6; y++) for (let a = -5; a < 6; a++) if (a * a + y * y < 21) put(hx + a, 17 + y, a * a + y * y > 13 ? g[2] : (a + 2) ** 2 + (y + 2) ** 2 < 4 ? "#ffffff" : g[a + y > 1 ? 3 : 5]); } re(); break;
      case "baston": box(hx - 1, 88, 2.4, 65, wood); part([[hx - 3, 84], [hx + 4, 84], [hx + 4, 88], [hx - 3, 88]], k.metalColor); re(); break;
      case "yay": for (let i = -46; i <= 46; i++) { const o = Math.round(9 - (i / 46) ** 2 * 13); [0, 1, 2, 3].forEach((q) => put(hx - o + q, 86 + i, q % 3 ? ramp(wood)[q === 1 ? 4 : 2] : ink)); } line(hx + 4, 41, hx + 4, 131, "#b9b2b0"); re(); break;
      case "kitap": part([[hx - 9, 76], [hx + 6, 73], [hx + 7, 88], [hx - 8, 91]], k.liningColor); line(hx - 7, 90, hx + 6, 87, "#d8cdb4", 1); put(hx - 1, 81, metal[5]); put(hx - 2, 82, metal[4]); put(hx, 82, metal[4]); put(hx - 1, 83, metal[3]); break;
      case "kalkan": { part([[hx - 2, 92], [hx + 2, 92], [hx + 1.6, 132], [hx, 139], [hx - 1.6, 132]], steel, { flat: 1 }); box(hx - 6, 89, 12, 3.4, k.metalColor); re(); const sx = Math.round(warp0(CX + s + 6, 76)); part([[sx - 11, 62], [sx, 59], [sx + 11, 62], [sx + 11, 80], [sx + 6, 92], [sx, 98], [sx - 6, 92], [sx - 11, 80]], armor); part([[sx - 8, 65], [sx, 62.6], [sx + 8, 65], [sx + 8, 79], [sx + 4, 88], [sx, 93], [sx - 4, 88], [sx - 8, 79]], k.liningColor); const n = NATIONS[k.nation] || NATIONS.ada; [...n[3].slice(0, 121)].forEach((c, i) => c === "#" && put(sx - 6 + (i % 11), 71 + Math.floor(i / 11), metal[4])); break; }
    }

    MODE = 0;
    if (x.has("sapka")) { OY = headY; MODE = 2; part(D([[-8.6, 15], [-8.4, 7], [-5, 3], [3, 2.4], [7.4, 5], [9, 13], [0, 16]]), C, { tone: (a, b) => (b > 11 ? -1.4 : 0) }); part(D([[-20, 19.6], [-13, 14], [-4, 11.6], [7, 10], [18, 8.4], [21, 10], [14, 14.4], [2, 17.4], [-9, 20], [-17, 22]]), C, { fall: 1.2, tone: (a, b, u) => (u > 0.4 ? -0.4 : 0.4) }); line(CX - 8, 12, CX + 8, 10, ramp(k.liningColor)[4]); line(CX - 8, 13, CX + 8, 11, ramp(k.liningColor)[2]); part(D([[-10, 9], [-7, 6.4], [-3.6, 8], [-3.4, 12], [-6.4, 14], [-9.6, 12.4]]), k.liningColor, { tone: (a, b) => ((a + b) % 3 === 0 ? -1.4 : 0.4) }); OY = 0; MODE = 0; }
    /* kalkık kol */
    const raise = (f, ex, ey, hx2, hy2) => { const sx = s - 1.5, al = k.sleeve === "genis" && !coat ? T : armC; part(D(limb(sx, 47, ex, ey, 3.6 + aw * 0.5, 3), f), al, { fall: 0, tone: () => (f > 0 ? -0.2 : 0.2) }); part(D(limb(ex + 0.6, ey + 1.6, hx2 + (ex - hx2) * 0.12, hy2 + (ey - hy2) * 0.12, k.sleeve === "genis" ? 4.4 : 3.1, k.hands === "ciplak" ? 2.3 : 3), f), k.hands === "ciplak" ? al : lea, { fall: 0, tone: () => 0.4 }); part(D([[hx2 - 2.6, hy2 - 2.4], [hx2 + 1.6, hy2 - 3], [hx2 + 2.8, hy2], [hx2 + 1.8, hy2 + 3], [hx2 - 2.2, hy2 + 2.8]], f), handC, { fall: 0, tone: () => 0.4 }); };
    if (free) { const [ex, ey, a, b] = free; raise(1, s + ex, ey, a < 100 ? a : s + a - 100, b); if (both) raise(-1, s + ex, ey, a < 100 ? a : s + a - 100, b);
      const px = CX + (a < 100 ? a : s + a - 100), py = b;
      if (F.prop === "sigara") { if (!F.lit) for (let i = 0; i < 7; i++) { put(px - 7 + i, py - 3, i < 2 ? "#ff8a3c" : i > 4 ? "#c08a4a" : "#efe9e0"); put(px - 7 + i, py - 2, ink); } if (F.lit) { put(px - 4, py - 2, "#c08a4a"); put(px - 3, py - 2, "#efe9e0"); put(px - 2, py - 2, "#efe9e0"); for (let i = -1; i < 4; i++) put(px + i, py - 3, "#efe9e0"); put(px + 4, py - 3, "#ffd05c"); put(px + 5, py - 3, "#ff6a2c"); put(px + 4, py - 4, "#ff6a2c"); } }
      if (F.prop === "cay") { const cx2 = px - 3; part([[cx2 - 4, py - 5], [cx2 + 4, py - 5], [cx2 + 3, py + 1], [cx2 + 1.4, py + 4], [cx2 - 1.4, py + 4], [cx2 - 3, py + 1]], "#d9cfc4", { flat: 1, tone: (q, b2) => (q < cx2 - 1 ? 1 : -0.4) }); line(cx2 - 4, py - 5, cx2 + 3, py - 5, "#f3e6d8"); line(cx2 - 3, py - 2, cx2 + 2, py - 2, "#8c2326"); line(cx2 - 5, py + 4, cx2 + 4, py + 4, "#c9bfb4"); line(cx2 - 4, py + 5, cx2 + 3, py + 5, ink); line(cx2 - 3, py - 4, cx2 + 2, py - 4, "#7a3a1c"); }
    }
    if (F.mark) { for (let y = 0; y < 12; y++) if (y < 7 || y > 8) for (let q = 0; q < 3; q++) put(CX + 20 + q, 8 + y, q === 2 ? "#d98a2c" : "#ffdf7a"); }

    /* dış kontur */
    MODE = 0; const g0 = (a, y) => (a >= 0 && y >= 0 && a < W && y < H ? G[y * W + a] : null);
    const o = G.slice(); for (let y = 0; y < H; y++) for (let a = 0; a < W; a++) if (!G[y * W + a]) { const n = g0(a - 1, y) || g0(a + 1, y) || g0(a, y - 1) || g0(a, y + 1); if (n) o[y * W + a] = mix(n, "#070508", 0.8); } G = o;
    const puff = (x, y, n, c) => { for (let i = 0; i < n; i++) { const y2 = Math.round(y - i * 2 - ((F.tick || 0) % 2)), q = Math.round(x + Math.sin((i + (F.tick || 0)) * 0.7) * (1 + i * 0.22)); if ((i * 7 + (F.tick || 0)) % 5 > 0 && !(y2 < 0)) { put(q, y2, c); if (i > 1) { put(q + 1, y2, c); put(q, y2 - 1, "#b5aec6"); } } } };
    if (F.smoke) { const [a, b, n] = F.smoke; puff(CX + (a < 100 ? a : s + a - 100), b, n, "#8d879b"); }
    if (F.breath) for (let i = 0; i < 9; i++) { const q = F.breath + i * 0.6; if ((i + F.tick) % 3) { const bx = CX + 10 + q * 1.6 + (i % 3), by = 33 + Math.sin(i * 2.1) * (1 + q * 0.3) - q * 0.4; put(bx, by, "#a59fb4"); put(bx + 1, by, "#a59fb4"); put(bx, by - 1, "#c4bed2"); put(bx + 1, by - 1, "#8d879b"); } }
    // nefes, zıplama, diz çökme: satırları kaydır
    if (F.bob || F.jump || kneel) { const P1 = Math.round(YM(86)), E = GROUND, K = kneel ? Math.round(24 * ST) : 0, br = Math.round(YM(70)), out = new Array(W * H).fill(null); for (let y = 0; y < H; y++) { let q; if (kneel) q = y < P1 + K ? y - K : y > E ? H : Math.round(P1 + ((y - P1 - K) * (E - P1)) / (E - P1 - K)); else if (F.jump) q = y + F.jump; else q = y <= br ? y - F.bob : y; if (q >= 0 && q < H) for (let a = 0; a < W; a++) out[y * W + a] = G[q * W + a]; } G = out; }
    return G;
  }
  /* ---------- Karşıdan bakan portre ---------- */
  function portraitGrid(look, mood) {
    const k = { ...DEFAULT_LOOK, ...(look || {}) }; Object.keys(SWATCHES).forEach((q) => (k[q] = safe(k[q], DEFAULT_LOOK[q])));
    G = new Array(W * H).fill(null); MODE = 1; OY = 5; T0 = 0; ST = 1; WIND = 0;
    const x = new Set(k.extras || []), slim = k.build === "ince" || k.build === "kadin", big = k.build === "kasli", m = MOODS[mood] ? mood : "sakin", hs = k.hair, cl = k.cloak, T = k.topColor, C = k.cloakColor;
    const skin = ramp(k.skin, 1), metal = ramp(k.metalColor), eye = ramp(k.eyeColor), hr = ramp(k.hairColor), lea = k.bootColor, armor = lum(k.metalColor) > 0.5 && rgb(k.metalColor)[2] < 110 ? "#646674" : k.metalColor, LD = mix("#120a12", k.hairColor, 0.08), sw = slim ? 25 : big ? 34 : 30;
    const strand = (a, b) => (hash(a * 3.7) - 0.5) * 1.1 + (Math.abs(b - (15 + (a - CX) ** 2 * 0.03)) < 1.2 && a < CX + 3 ? 1.3 : 0), hf = (p, o = {}) => part(p, k.hairColor, { fall: 0.3, tone: strand, ...o }), hb = (p, o = {}) => part(p, k.hairColor, { fall: 0.3, tone: (a, b) => strand(a, b) - 1.3, ...o }), both = (f) => [-1, 1].forEach(f);
    if (x.has("hale")) for (let a = 0; a < 360; a += 0.6) { const q = (a * Math.PI) / 180, w = 1 + Math.round(2.6 * (0.5 + 0.5 * Math.sin(q))); for (let r = 28; r < 28 + w; r++) put(CX - 0.5 + Math.cos(q) * r, 34 + Math.sin(q) * r, metal[r === 28 ? 4 : 3]); if (Math.round(a * 10) % 200 === 0) for (let r = 30; r < 34; r++) put(CX - 0.5 + Math.cos(q) * r, 34 + Math.sin(q) * r, metal[4]); }
    if (x.has("kanat")) both((f) => { for (let i = 0; i < 6; i++) part(D([[14, 60 - i * 4], [30 + i * 1.4, 50 - i * 8], [36, 44 - i * 7], [30, 60 - i * 6]], f), C, { tone: () => (i % 2 ? -0.4 : 0.2) }); });
    if (x.has("duvak")) part(S([[0, 3], [9, 4.4], [16, 10], [19, 22], [22, 48], [27, 74], [0, 74]]), mix(C, "#cfc8bd", lum(C) > 0.5 ? 0 : 0.75), { tone: (a, b, u, v) => fold(9)(a, b, u, v) - 0.7 });
    if (cl === "yaka") both((f) => part(D([[6, 62], [9, 50], [18, 38], [25, 30], [26, 44], [30, 62]], f), f < 0 ? C : k.liningColor, { tone: () => (f > 0 ? -0.8 : 0) }));
    if (cl === "kapuson") part(S([[0, 0], [8, 2], [17, 9], [21, 22], [21, 40], [24, 58], [0, 60]]), k.liningColor, { tone: () => -1.6 });
    // arka saç
    if (["uzun", "dalgali", "bukle"].includes(hs)) hb(S([[0, 10], [15, 16], [17.6, 40], [20, 74], [0, 74]]), { wave: hs === "uzun" ? 0 : (y) => Math.sin(y * (hs === "bukle" ? 0.7 : 0.34)) * 1.3 });
    if (hs === "savrulan") hb(D([[-12, 12], [-22, 20], [-31, 24], [-24, 29], [-34, 36], [-25, 39], [-32, 49], [-22, 48], [-23, 58], [-14, 54], [12, 52], [18, 44], [16, 20]]));
    if (hs === "yele") hb(S([[0, 0], [5, 4], [9, 1], [12, 7], [19, 6], [17, 13], [25, 16], [20, 22], [28, 29], [20, 32], [26, 42], [18, 44], [21, 54], [12, 52], [0, 56]]));
    if (["kut", "daginik"].includes(hs)) hb(S([[0, 10], [15, 16], [17, 34], [16, 50], [0, 52]]));
    if (hs === "kuyruk") hf(D([[4, 9], [14, 7], [23, 12], [27, 24], [25, 40], [30, 54], [27, 70], [21, 74], [21, 54], [17, 38], [16, 22]]));
    if (hs === "topuz") hf(S([[0, -3], [5, -2.4], [8, 1.6], [7.4, 7], [3, 10], [0, 10]]));
    // boyun ve gövde
    const nk = slim ? 5.6 : 7.4; part(S([[nk, 42], [nk, 55], [nk + 4, 59.6], [sw * 0.62, 62], [sw * 0.6, 76], [0, 76]]), k.skin, { fall: 0, flat: 1, tone: (a, b) => (b < 55 - Math.abs(a + 0.5 - CX) * 0.35 ? (((a + b) & 1) && b > 50 ? -0.4 : -1.4) : 0.4) });
    const cloth = (p, c, o) => part(p, c, { fall: 0.8, ...o }), shY = 60.4, body = (inn) => S([[inn, 58], [nk + 6, 59], [sw * 0.72, 61.6], [sw * 0.94, 65], [sw, 76], [0, 76], [0, 60 + inn * 0.7]]);
    if (k.top === "ciplak" || k.top === "korse") { part(S([[nk + 3, 59], [sw * 0.72, 61.6], [sw * 0.94, 65], [sw, 76], [0, 76], [0, 62]]), k.skin, { flat: 1, fall: 0, tone: (a, b) => 0.5 - (Math.abs(Math.abs(a + 0.5 - CX) - sw * 0.66) < 1 && b > 69 ? 1.6 : 0) }); if (slim) cloth(S([[0, 74], [5, 71.6], [sw * 0.6, 71], [sw * 0.6, 76], [0, 76]]), T); }
    else if (k.top === "zirh") { cloth(body(nk + 1), armor, { tone: (a, b) => (b === 70 ? -2 : 0) }); cloth(S([[nk + 0.6, 49], [nk + 3, 59], [0, 64]]), armor, { hole: S([[nk - 1, 46], [0, 52]]) }); }
    else if (["kaftan", "ceket"].includes(k.top)) { cloth(body(nk), T); cloth(S([[nk + 0.4, 48], [nk + 2.6, 60], [0, 64]]), T, { hole: S([[nk - 0.6, 46], [nk - 1.4, 50], [0, 52.6]]), tone: () => 0.4 }); if (k.top === "kaftan") { both((f) => { for (let y = 49; y < 60; y++) put(CX + f * (nk + (y - 48) * 0.18) - (f < 0 ? 0 : 1), y, metal[y % 3 ? 4 : 2]); }); for (let y = 54; y < 76; y++) { const q = y % 6; [[0], [1], [2, 0], [2], [1], [0]][q].forEach((d) => { put(CX + d, y, metal[4]); put(CX - 1 - d, y, metal[4]); }); } } else for (let y = 62; y < 76; y += 5) { put(CX - 4, y, metal[5]); put(CX + 3, y, metal[4]); put(CX - 4, y + 1, metal[1]); put(CX + 3, y + 1, metal[1]); } }
    else if (k.top === "sarinma") { cloth(body(nk), T); cloth(S([[nk + 1, 52], [nk + 6, 57], [sw * 0.6, 63], [0, 72]]), T, { hole: S([[nk, 48], [0, 55]]), tone: (a, b) => ((b + Math.round(Math.abs(a - CX) * 0.4)) % 4 === 0 ? -1.8 : 0.5) }); }
    else { cloth(body(k.top === "yelek" ? 8 : nk + 1), k.top === "yelek" ? lea : T, { hole: S([[nk + 2, 56], [0, 72]]) }); both((f) => cloth(D([[1, 60], [nk, 50.6], [nk + 5, 58], [nk + 1, 67]], f), T, { tone: () => 0.6 })); if (k.top === "kravat") { const t2 = ramp(k.liningColor); cloth(S([[0, 58], [3, 59], [2, 63], [0, 64]]), k.liningColor); cloth(S([[1.6, 63], [4, 76], [0, 76], [0, 63]]), k.liningColor); } }
    // pelerin
    if (!["yok", "sal"].includes(cl)) { both((f) => cloth(D([[cl === "kisa" ? 1 : nk + 3, 57], [nk + 6, 57], [sw * 0.78, 60], [sw + 2, 65], [sw + 5, 76], [cl === "kisa" ? 1 : sw * 0.52, 76], [cl === "kisa" ? 1 : nk + 5, 66]], f), C, { tone: fold(4, 0.8) })); if (cl === "kisa") { cloth(S([[nk + 0.4, 48], [nk + 3, 59], [0, 63]]), k.liningColor, { hole: S([[nk - 0.6, 46], [0, 53]]) }); for (let y = 62; y < 76; y += 5) { put(CX - 1, y, metal[5]); put(CX, y, metal[3]); } } else { line(CX - nk - 5, 65, CX, 69, metal[4]); line(CX + nk + 4, 65, CX, 69, metal[3]); } }
    if (cl === "sal" || cl === "kapuson") cloth(S([[nk + 1, 48], [nk + 8, 54], [sw * 0.74, 62], [6, 74], [0, 76]]), C, { hole: S([[nk, 46], [0, 53]]), tone: (a, b) => { const q = (b + Math.round(Math.abs(a - CX) * 0.5)) % 6; return q < 1 ? -1.9 : q < 3 ? 0.8 : 0; } });
    if (k.shoulder !== "yok") both((f) => { if (k.shoulder === "tek" && f > 0) return; if (k.shoulder === "kurk") return part(D([[nk + 3, 55], [nk + 7, 53], [nk + 10, 56], [sw * 0.75, 55], [sw + 1, 59], [sw + 5, 62], [sw + 4, 72], [sw - 3, 70], [sw * 0.6, 73], [nk + 4, 66]], f), mix(C, "#7c7280", 0.42), { tone: (a, b) => (hash(a * 7 + b * 2.3) - 0.5) * 2.8 }); cloth(D([[sw * 0.52, 60], [sw * 0.72, 55.6], [sw + 1, 57], [sw + 6, 65], [sw + 6, 76], [sw * 0.6, 76]], f), armor, { tone: (a, b) => (b < 60 ? 1 : b === 69 ? -2 : 0) }); if (k.shoulder === "dikenli") [0.62, 0.86, 1.08].forEach((q) => part(D([[sw * q - 3, 60], [sw * q + 1, 45], [sw * q + 3, 60]], f), armor)); });
    if (x.has("kolye")) { for (let i = 0; i < 13; i++) { put(CX - nk - 1 + i * 0.5, 57 + i, metal[4]); put(CX + nk - i * 0.5, 57 + i, metal[3]); } for (let i = 0; i < 5; i++) { put(CX - 5 + i, 69 + i, metal[4]); put(CX + 4 - i, 69 + i, metal[3]); } line(CX - 5, 69, CX + 4, 69, metal[5]); }
    // yüz
    both((f) => part(x.has("elf") ? D([[11, 31], [16, 28], [25, 21], [20, 34], [13, 40]], f) : D([[11, 31], [14.6, 30], [15.6, 34], [13.6, 40], [11, 40]], f), k.skin, { tone: (a, b) => (Math.abs(a + 0.5 - CX) > 13 && b > 33 ? -1 : 0.2) }));
    part(S(slim ? [[0, 17], [11, 18], [12.8, 26], [12.4, 34], [10.4, 40.6], [6, 46.6], [2, 50], [0, 50.4]] : [[0, 17], [11.4, 18], [13.2, 26], [12.8, 35], [11.4, 41.6], [7.6, 47.6], [3.4, 51.4], [0, 52]]), k.skin, { fall: 0, flat: 1, tone: (a, b) => { const d = Math.abs(a + 0.5 - CX), up = b < 27, mid = b < 31; return up ? -1 : mid ? ((a + b) & 1 ? -1 : 0.6) : d > 11.4 && a > CX ? -0.7 : 1; } });
    const X = (f, d) => (f < 0 ? CX - 1 - d : CX + d), lipD = mix(k.skin, slim ? "#8c2434" : "#7a3a3c", 0.8), lipL = mix(k.skin, slim ? "#c8505a" : "#b06a64", slim ? 0.68 : 0.5), red = mix(k.skin, "#a83c48", 0.62), glow = x.has("isilti"), white = glow ? "#eaf3ff" : mix("#f2eef0", k.skin, 0.08);
    const big3 = m === "saskin", sleepy = m === "utangac" || m === "uzgun", col = { L: LD, r: red, w: white, v: mix(white, "#9a86a0", 0.35), i: glow ? "#cfe3ff" : eye[1], j: glow ? "#e4f0ff" : eye[3], k: glow ? "#ffffff" : eye[5], P: glow ? "#ffffff" : mix(eye[1], "#08040a", 0.75), x: "#ffffff" };
    const er = (y, str) => both((f) => [...str].forEach((c, i) => c !== "." && put(X(f, 3 + i), y, col[c])));
    if (sleepy) { er(33, ".LLLLLLL"); er(34, "rvPPPivL"); er(35, "rwiPPjwr"); er(36, ".rrrrrr."); }
    else { const y = big3 ? 31 : 32; er(y, ".LLLLLLL"); er(y + 1, "LviPPivL"); er(y + 2, "rwPPPiwL"); er(y + 3, "rwjPPjwr"); if (slim || big3) { er(y + 4, ".wjkkjw."); er(y + 5, "..rrrr.."); if (big3) { er(y + 4, "rwjkkjwr"); } } else er(y + 4, "..rrrr.."); both((f) => put(X(f, 5) + (f < 0 ? -1 : 0), y + 1, "#ffffff")); }
    if (slim) both((f) => { const y = big3 ? 31 : sleepy ? 33 : 32; put(X(f, 11), y - 1, LD); put(X(f, 10), y - 1, LD); [4, 5, 6, 7, 8].forEach((d) => put(X(f, d), y - 2, mix(k.skin, "#a83c48", 0.3))); });
    put(CX - 1, 41, red); put(CX, 41, mix(red, k.skin, 0.4)); put(CX, 40, mix(red, k.skin, 0.6));
    if (m === "utangac" || m === "mutlu") both((f) => { for (let y = 38; y < 41; y++) for (let d = 7; d < 12; d++) if ((d + y) % 2 === 0 || m === "utangac") put(X(f, d), y, mix(k.skin, "#e0505c", m === "utangac" ? 0.38 : 0.24)); });
    const my = 45; if (big3) { for (let y = 0; y < 4; y++) for (let d = 0; d < 2; d++) both((f) => put(X(f, d), 44 + y, d && (y === 0 || y === 3) ? lipD : "#3a0c14")); }
    else { const w = slim ? 2 : 3; for (let d = 0; d <= w; d++) both((f) => put(X(f, d), my + (d === w && (m === "mutlu" || m === "utangac") ? -1 : d === w && (m === "uzgun" || m === "kizgin") ? 1 : 0), lipD)); if (m === "mutlu") both((f) => put(X(f, w + 1), my - 1, lipD)); for (let d = 0; d < w; d++) both((f) => put(X(f, d), my + 1, lipL)); if (slim) both((f) => { put(X(f, 1), my - 1, lipL); put(X(f, 0), my + 2, mix(k.skin, "#a83c48", 0.2)); }); }
    if (x.has("dovme")) { both((f) => [38, 39, 40, 41, 42, 43].forEach((y) => put(X(f, 6), y, "#33265c"))); [[0, 47], [0, 48], [0, 49]].forEach(([d, y]) => both((f) => put(X(f, d), y, "#33265c"))); }
    if (x.has("yara")) [[-9, 25], [-9, 26], [-8, 27], [-8, 28], [-8, 29], [-7, 30], [-7, 31], [-6, 38], [-6, 39], [-6, 40], [-5, 41], [-5, 42]].forEach(([d, y]) => { put(CX + d, y, "#a03a44"); put(CX + d + 1, y, mix(k.skin, "#a03a44", 0.4)); });
    if (k.beard === "kirli") for (let y = 40; y < 53; y++) for (let d = -13; d < 13; d++) { const c = at(CX + d, y); if ((d + y) % 2 === 0 && skin.includes(c) && c !== skin[0] && (y > 47 || Math.abs(d + 0.5) > 5.5 || y === 43)) put(CX + d, y, mix(c, k.hairColor, 0.32)); }
    if (k.beard === "sakal" || k.beard === "uzun") hf(S([[13, 34], [12.6, 44], ...(k.beard === "uzun" ? [[12, 60], [7, 72], [0, 78]] : [[9, 53], [4, 58], [0, 59]])]), { hole: S([[11.4, 33], [9.6, 40], [4.6, 42.4], [4.4, 47.6], [0, 48]]), tone: (a, b) => (hash(a * 3.1 + Math.floor(b / 5)) - 0.5) * 1.8 });
    if (["biyik", "sakal", "uzun"].includes(k.beard)) both((f) => { for (let d = 0; d < 7; d++) { put(X(f, d), 43 + (d > 4 ? 1 : 0), hr[f < 0 ? 4 : 3]); if (d > 1) put(X(f, d), 44 + (d > 5 ? 1 : 0), hr[1]); } });
    if (x.has("pece")) { part(S([[13, 39], [11, 46], [6, 56], [0, 62], [0, 40]]), "#2a2438", { tone: fold(6) }); line(CX - 13, 39, CX + 12, 39, metal[4]); for (let d = -12; d < 13; d += 4) put(CX + d, 40, metal[5]); }
    // ön saç
    const cap = (wb, yb, inn, o) => hf(S([[0, 6.4], [6, 7], [11, 9.6], [14.8, 14.6], [16.6, 23], [wb, yb - 6], [wb - 2, yb], [inn, yb - 5], [13.2, 40], [12.8, 28], [10.6, 21], [0, 18.6]]), o), wv = (amp, fr) => ({ wave: (y) => (y > 36 ? Math.sin(y * fr) * amp : 0) });
    if (hs === "kel") { for (let y = 17; y < 26; y++) for (let d = -11; d < 11; d++) { const c = at(CX + d, y); if (c && c !== skin[0]) put(CX + d, y, y < 20 ? skin[4] : skin[3]); } part(S([[0, 9.6], [6, 10.4], [10.6, 14], [12.6, 21], [12.4, 25], [0, 24]]), k.skin, { fall: 0, flat: 1, open: true, tone: (a, b) => (Math.abs(a - CX + 4) < 3 && b > 12 && b < 15 ? 2 : 0.6) }); for (let y = 11; y < 25; y++) for (let d = -12; d < 12; d++) if ((d + y) % 2 === 0) { const c = at(CX + d, y); if (skin.includes(c) && c !== skin[0]) put(CX + d, y, mix(c, k.hairColor, 0.12)); } }
    else if (hs === "daginik") hf(S([[0, 3], [3, 6], [8, 3.4], [10, 8], [16, 7], [16, 13], [21, 16], [17.6, 21], [22, 28], [17, 30], [19, 40], [15.6, 38], [14, 46], [12.8, 36], [12.6, 27], [10, 21], [0, 18]]));
    else if (hs === "yele") hf(S([[0, 2], [4, 7], [9, 4], [12, 10], [17, 11], [16, 18], [18, 26], [13.4, 28], [11, 21], [0, 17]]));
    else if (hs === "uzun") cap(18, 78, 11); else if (hs === "dalgali") cap(20, 78, 11.6, wv(1.6, 0.32)); else if (hs === "bukle") cap(21, 76, 12, { ...wv(1.8, 0.7), tone: (a, b) => strand(a, b) + (b > 34 && Math.sin(b * 0.8 + a * 0.8) > 0.5 ? -1.6 : 0) });
    else if (hs === "kut") cap(17.4, 50, 12.6); else if (hs === "savrulan") cap(17, 48, 13); else cap(15.8, 36, 13);
    if (hs === "orgu") for (let i = 0; i < 6; i++) part(D([[12, 40 + i * 7], [16, 37 + i * 7], [20.4, 40 + i * 7], [19, 47 + i * 7], [16, 50 + i * 7], [13, 47 + i * 7]]), k.hairColor, { tone: () => (i % 2 ? 0.3 : -0.4) });
    if (hs !== "kel" && k.bangs !== "yok") hf(k.bangs === "var" || hs === "kut" ? D([[-13.6, 17], [13.6, 17], [14, 36], [12, 29], [10.4, 24.4], [8, 29.4], [6, 24], [3.4, 30.4], [1.2, 24.4], [-1.8, 31.6], [-3.8, 24.6], [-6.8, 30], [-8.8, 24.6], [-11.4, 30], [-14, 37]]) : D([[-13.6, 16], [13.6, 16], [14, 37], [12.2, 30], [9.6, 23.4], [5.4, 19.4], [2.4, 23.4], [-1.6, 27], [-6, 29.4], [-10.6, 30.6], [-12.4, 34], [-14, 39]]));
    // kaşlar saçın üstünde
    const bo = { sakin: (d) => 0, mutlu: (d) => (d > 4 && d < 9 ? -1 : 0), utangac: (d) => (d < 6 ? -1 : 0), kizgin: (d) => (d < 5 ? 1 : d < 8 ? 0 : -1), uzgun: (d) => (d < 5 ? -2 : d < 8 ? -1 : 0), saskin: (d) => -2 }[m], bc = lum(k.hairColor) > 0.6 ? mix(k.hairColor, "#5a4030", 0.6) : mix(k.hairColor, "#0b0812", 0.45);
    both((f) => { for (let d = 3; d < (slim ? 10 : 11); d++) { put(X(f, d), 29 + bo(d) + (d > 8 && slim ? 1 : 0), bc); if (!slim && d < 10) put(X(f, d), 28 + bo(d), bc); } });
    if (x.has("bant")) { line(CX - 15, 38, CX + 14, 22, LD, 2); part(D([[-12, 29], [-2.4, 28], [-2.6, 37], [-6, 41], [-11, 38.6]]), "#2a2530"); }
    if (x.has("kupe")) both((f) => [40, 41, 42, 43, 44, 45, 46].forEach((y, i) => put(X(f, 14), y, metal[[2, 4, 5, 3, 4, 5, 2][i]])));
    if (x.has("duvak")) part(S([[0, 4], [8, 5], [15, 10], [18.6, 22], [21, 46], [26, 70], [18, 72], [15.6, 44], [14.6, 26], [10, 15], [0, 12.6]]), mix(C, "#cfc8bd", lum(C) > 0.5 ? 0 : 0.75), { tone: fold(8, 0.9) });
    if (cl === "kapuson") part(S([[0, 1], [7, 2.6], [15.6, 9], [20, 21], [20, 42], [17, 56], [0, 62]]), C, { hole: S([[0, 9.6], [8, 12], [14.6, 20], [15, 40], [10, 52], [0, 57]]), tone: (a, b, u) => fold(5, 0.7)(a, b, u, 0.6) });
    if (x.has("boynuz")) both((f) => part(D([[8, 11], [15, 10], [22, 5], [23, -4], [28, 3], [26, 13], [17, 18], [11, 18]], f), "#5c5058", { tone: (a, b) => ((a + b) % 5 === 0 ? -1.4 : 0) }));
    const crown = (c, t) => { [[0, 9 * t], [7.6, 6], [14.6, 7 * t]].forEach(([d, h2]) => both((f) => { part(D([[d - 3.4, 14], [d, 13 - h2], [d + 3.4, 14]], f), c, { flat: 1, tone: () => 0.6 }); put(X(f, d), 12 - h2, ramp(c)[5]); })); part(S([[0, 13], [16.8, 11.4], [16.8, 17], [0, 19]]), c, { flat: 1, tone: (a, b) => (b < 15 ? 1 : 0) }); for (let d = 4; d < 16; d += 4) both((f) => put(X(f, d), 15, ramp(c)[1])); part(S([[2.4, 14], [2.4, 17], [0, 18.6], [0, 12.6]]), "#b02a32", { flat: 1 }); };
    if (x.has("demirtac")) crown("#85849a", 0.8); if (x.has("altintac")) crown("#c9a050", 1);
    if (x.has("sapka")) { part(S([[0, -4], [9, -3], [13, 3], [14, 14], [0, 15]]), C, { tone: (a, b) => (b > 9 ? -1.3 : 0) }); part(S([[0, 11], [16, 11.6], [30, 15], [30, 18], [15, 20], [0, 20.6]]), C); line(CX - 14, 9, CX + 13, 9, ramp(k.liningColor)[4], 1); line(CX - 14, 10, CX + 13, 10, ramp(k.liningColor)[3], 1); part(D([[-15, 4], [-11, 1], [-6, 4], [-6, 9], [-10, 12], [-15, 9]]), k.liningColor, { tone: (a, b) => ((a + b) % 3 === 0 ? -1.4 : 0.4) }); }
    const o = G.slice(), g0 = (a, y) => (a >= 0 && y >= 0 && a < W && y < H ? G[y * W + a] : null); for (let y = 0; y < 100; y++) for (let a = 0; a < W; a++) if (!G[y * W + a]) { const n = g0(a - 1, y) || g0(a + 1, y) || g0(a, y - 1) || g0(a, y + 1); if (n) o[y * W + a] = mix(n, "#070508", 0.8); }
    WIND = 1; OY = 0; return o;
  }
  /* ---------- Eylemler ---------- */
  // ad, sohbete yazılan hareket, yapay zekâya not, sürekli mi
  const ACTIONS = {
    konus: ["Konuş", "konuşur", 0], sigara: ["Sigara iç", "sigarasından bir nefes çeker", 1], cay: ["Çay iç", "çayını yudumlar", 1], sasir: ["Şaşır", "şaşkınlıkla irkilir", 0], biat: ["Biat et", "diz çöküp biat eder", 1],
    selam: ["El salla", "elini kaldırıp selam verir", 0], gul: ["Kahkaha at", "kahkaha atar", 0], agla: ["Ağla", "gözyaşlarına boğulur", 1], dusun: ["Düşün", "elini çenesine götürüp düşünür", 1]
  };
  function frameOf(action, t, mood) { // t: saniyede 8 adım
    const F = { bob: t % 16 > 8 ? 1 : 0, blink: t % 37 > 34 }, talk = [0, 1, 2, 1, 0, 2, 1, 0][Math.floor(t / 1.4) % 8]; let m = mood;
    switch (action) {
      case "konus": F.mouth = talk; F.hand = t % 14 < 7 ? [3, 65, 106, 58] : [3, 65, 107, 54]; break;
      case "agiz": F.mouth = talk; break;
      case "sigara": { const c = t % 40; F.tick = t; F.prop = "sigara"; if (c < 11) { F.hand = [5, 62, 8, 36]; F.lit = 1; F.smoke = [11, 30, 11]; F.blink = c > 3 && c < 9; } else { F.hand = [4, 65, 104, 60]; F.smoke = [97, 55, 20]; if (c > 13 && c < 23) { F.breath = c - 12; F.mouth = 1; } } F.bob = 0; break; }
      case "cay": { const c = t % 36; F.tick = t; F.prop = "cay"; F.bob = 0; if (c > 17 && c < 28) { F.hand = [5, 60, 7, 38]; F.blink = 1; } else if ((c > 15 && c < 18) || c === 28) F.hand = [4, 63, 5, 47]; else { F.hand = [4, 66, 6, 60]; F.smoke = [3, 52, 8]; } break; }
      case "sasir": m = "saskin"; F.blink = 0; F.bob = 0; F.jump = t < 2 ? 2 : t < 4 ? 4 : t < 5 ? 2 : 0; F.hand = [5, 60, 11, 39]; F.both = 1; F.mark = t % 6 < 4; break;
      case "biat": F.bob = 0; if (t < 3) { F.head = 1; F.hand = [5, 64, 5, 58]; } else { F.kneel = 1; F.head = 3; F.blink = 1; F.hand = [5, 64, 4, 56]; } break;
      case "selam": F.hand = t % 6 < 3 ? [6, 50, 109, 28] : [6, 50, 106, 27]; if (mood === "sakin") m = "mutlu"; break;
      case "gul": m = "mutlu"; F.blink = 1; F.mouth = t % 4 < 2 ? 2 : 1; F.bob = t % 4 < 2 ? 1 : 0; F.head = t % 4 < 2 ? 0 : 0; F.hand = [5, 63, 4, 60]; break;
      case "agla": m = "uzgun"; F.tear = Math.floor(t / 1.5) % 8; F.head = 1; F.blink = t % 20 > 9; F.bob = t % 10 < 2 ? 1 : 0; break;
      case "dusun": F.hand = [5, 63, 5, 39]; F.blink = t % 30 > 27; break;
    }
    return [m, F];
  }
  const frames = new Map();
  function draw(cv, look, mood, action, t) { // sahnedeki canlı karakter
    const [m, F] = frameOf(action, t, mood || "sakin"), key = JSON.stringify([look, m, F]); if (cv._k === key) return; cv._k = key;
    if (!frames.has(key)) { if (frames.size > 260) frames.clear(); const c = document.createElement("canvas"); c.width = W; c.height = H; const g = sprite(look, m, F), q = c.getContext("2d"), im = q.createImageData(W, H); for (let i = 0; i < W * H; i++) if (g[i]) { const p = rgb(g[i]); im.data.set([p[0], p[1], p[2], 255], i * 4); } q.putImageData(im, 0, 0); q.globalCompositeOperation = "destination-over"; q.fillStyle = "rgba(4,3,6,.42)"; for (let y = -6; y <= 6; y++) { const w = Math.round(36 * Math.sqrt(1 - (y / 6.6) ** 2)); q.fillRect(CX - w - 3, GROUND - 1 + y, w * 2, 1); } frames.set(key, c); }
    if (cv.width !== W) { cv.width = W; cv.height = H; } const x = cv.getContext("2d"); x.clearRect(0, 0, W, H); x.drawImage(frames.get(key), 0, 0);
  }
  function render(look, mood, crop) {
    const flat = crop.length > 4, g = flat ? portraitGrid(look, mood) : sprite(look, mood), [x0, y00, w, h] = crop, y0 = y00 + T0, c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = g[(y + y0) * W + x + x0]; if (v) { q.fillStyle = v; q.fillRect(x, y, 1, 1); } }
    return c.toDataURL();
  }

  /* ---------- Mekânlar ---------- */
  const TIMES = { gunduz: "Tutulma", aksam: "Kızıl akşam", gece: "Gece" };
  const SCENES = { kiyi: "Sürgün adası", kamp: "Ada kampı", taht: "Taht salonu", galeri: "Kemerli galeri", avlu: "Kale avlusu", tapinak: "Tapınak", oda: "Yatak odası", arsiv: "Arşiv", zindan: "Zindan", sokak: "Kasaba sokağı", han: "Han", col: "Kum denizi", liman: "Gök limanı" };
  const cache = new Map();
  const art = (name, crop) => (look, mood) => { const key = name + mood + JSON.stringify(look || {}); if (!cache.has(key)) { if (cache.size > 300) cache.clear(); cache.set(key, render(look, mood, crop)); } return cache.get(key); };
  window.ART = { ACTIONS, draw, OPTIONS, LABELS, GROUPS, MOODS, SWATCHES, DEFAULT_LOOK, PRESETS, NATIONS, SCENES, TIMES, sigil, character: art("c", [0, 0, W, H]), W, H, face: art("f", [40, 27, 32, 32, 1]), bust: art("b", [20, 0, 72, 72, 1]),
    scene: (id, time) => `mekan/${SCENES[id] ? id : "kiyi"}-${TIMES[time] ? time : "gunduz"}.png` };
})();
