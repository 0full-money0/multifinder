/* Fond du site : des milliers de points dessinent le logo, un réseau, un radar… selon la section vue.
   Chaque section porte data-forme (la forme), data-x / data-y (son centre dans la fenêtre, de 0 à 1),
   data-taille (sa demi-largeur, en part du plus petit côté) et data-force (son opacité) ; data-m-* remplace
   ces valeurs sur téléphone. Entre deux sections, la forme change au rythme du défilement.
   Les points s'effacent sous les textes : ceux marqués data-calme, sinon tous ceux de la section.
   Le mouvement (volume, courant dans les points, lumière, souris, vol d'une forme à l'autre) est voulu : ne pas le retirer.
   Sans WebGL, la classe sans-gl laisse la place au fond simple du CSS. */
(function () {
  "use strict";
  const toile = document.getElementById("points");
  if (!toile) return;
  const racine = document.documentElement;
  const gl = toile.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) { racine.classList.add("sans-gl"); return; }

  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const petit = matchMedia("(max-width: 860px)");
  const N = petit.matches ? 6000 : 15000;
  const LIBRES = petit.matches ? 90 : 240;   // points qui dérivent partout, hors des formes
  const ENTREE = 1500;                       // durée de l'arrivée, en ms
  const ZONES = 16;                          // textes protégés en même temps

  /* ---------- formes, dessinées dans une petite toile (repère de 420) puis lues point par point ---------- */
  const T = 512;
  const FORMES = {
    logo(c) {
      c.lineWidth = 3.7 * 10.5; c.beginPath();
      [[[8, 29], [8, 11], [16.5, 21], [25, 11], [25, 29]], [[25, 11], [32, 11]], [[25, 20], [30.5, 20]]]
        .forEach(l => l.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x * 10.5, y * 10.5)));
      c.stroke();
    },
    reseau(c) {
      const n = [[210, 205, 30], [70, 95, 18], [345, 70, 20], [372, 262, 17], [250, 372, 19], [62, 300, 21], [196, 48, 11], [130, 208, 10], [300, 168, 11]];
      const l = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 6], [2, 6], [2, 3], [4, 5], [7, 0], [7, 5], [8, 0], [8, 2]];
      c.lineWidth = 2.4;
      l.forEach(([a, b]) => { c.beginPath(); c.moveTo(n[a][0], n[a][1]); c.lineTo(n[b][0], n[b][1]); c.stroke(); });
      n.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
    },
    radar(c) {
      c.lineWidth = 3;
      [195, 146, 98, 50].forEach(r => { c.beginPath(); c.arc(210, 210, r, 0, 7); c.stroke(); });
      c.beginPath(); c.moveTo(210, 210); c.arc(210, 210, 195, -1.15, -.55); c.closePath();
      c.globalAlpha = .3; c.fill(); c.globalAlpha = 1;
      [[118, 128, 11], [300, 300, 13], [96, 268, 9], [258, 92, 10], [210, 210, 8]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
    },
    maisons(c) {
      const maison = (x, y, s) => {
        c.beginPath(); c.moveTo(x - 62 * s, y); c.lineTo(x, y - 58 * s); c.lineTo(x + 62 * s, y);
        c.moveTo(x - 46 * s, y - 12 * s); c.lineTo(x - 46 * s, y + 66 * s); c.lineTo(x + 46 * s, y + 66 * s); c.lineTo(x + 46 * s, y - 12 * s); c.stroke();
        c.fillRect(x - 13 * s, y + 22 * s, 26 * s, 44 * s);
      };
      c.lineWidth = 8; maison(92, 262, 1.15); maison(328, 262, 1.15);
      c.lineWidth = 5; c.setLineDash([3, 15]);
      c.beginPath(); c.moveTo(98, 172); c.quadraticCurveTo(210, 40, 322, 172); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(210, 106, 15, 0, 7); c.fill();
    },
    retour(c) {
      c.lineWidth = 24; c.beginPath(); c.arc(214, 222, 134, -2.55, 2.2); c.stroke();
      c.beginPath(); c.moveTo(66, 62); c.lineTo(76, 184); c.lineTo(186, 140); c.closePath(); c.fill();
    },
    grille(c) {
      const h = [[40, 40, 100, 150], [160, 40, 100, 150], [280, 40, 100, 150], [40, 230, 100, 150], [160, 230, 100, 150], [280, 230, 100, 150]];
      c.lineWidth = 5; h.forEach(([x, y, w, k]) => c.strokeRect(x, y, w, k));
      c.beginPath(); c.arc(90, 108, 28, 0, 7); c.fill();
      for (let i = 0; i < 5; i++) c.fillRect(172 + i * 16, 170 - i * 24, 9, 12 + i * 24);
      c.beginPath(); c.moveTo(330, 72); c.lineTo(362, 128); c.lineTo(298, 128); c.fill();
      c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(52, 270 + i * 24); c.bezierCurveTo(75, 256 + i * 24, 105, 288 + i * 24, 128, 270 + i * 24); c.stroke(); }
      c.beginPath(); c.arc(210, 298, 30, .8, 5.5); c.lineTo(212, 298); c.fill();
      for (let i = 0; i < 6; i++) { c.save(); c.translate(330, 300); c.rotate(i * Math.PI / 3); c.fillRect(-4, -38, 8, 30); c.restore(); }
    },
    fleche(c) {
      c.lineWidth = 34; c.beginPath(); c.moveTo(210, 62); c.lineTo(210, 262); c.moveTo(120, 186); c.lineTo(210, 274); c.lineTo(300, 186); c.stroke();
      c.beginPath(); c.moveTo(84, 296); c.lineTo(84, 356); c.lineTo(336, 356); c.lineTo(336, 296); c.stroke();
    },
  };

  const hasard = (() => { let g = 20261222; return () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 4294967296; }; })();

  /* Les pixels sont lus le long d'une courbe de Hilbert : les points se répartissent régulièrement. */
  let courbe = null;
  function hilbert() {
    const o = new Uint32Array(T * T);
    for (let d = 0; d < o.length; d++) {
      let x = 0, y = 0;
      for (let e = 1, t = d; e < T; e *= 2, t >>= 2) {
        const rx = 1 & (t >> 1), ry = 1 & (t ^ rx);
        if (!ry) { if (rx) { x = e - 1 - x; y = e - 1 - y; } const z = x; x = y; y = z; }
        x += e * rx; y += e * ry;
      }
      o[d] = y * T + x;
    }
    return o;
  }

  /* Range les points par colonnes, puis de haut en bas : chaque point va au plus près d'une forme à l'autre.
     Le passage est une déformation continue, pas un nuage. */
  function ranger(pts) {
    const n = N - LIBRES, c = Math.ceil(Math.sqrt(n)), cles = new Uint32Array(n), sortie = pts.slice();
    const cle = (v, i) => Math.floor((v + 1.02) / 2.04 * 131071) * 16384 + i;   // position sur 17 bits, numéro sur 14
    for (let i = 0; i < n; i++) cles[i] = cle(pts[(i + LIBRES) * 3], i);
    cles.sort();
    for (let k = 0; k < n; k += c) {
      const col = cles.subarray(k, k + c);
      for (let i = 0; i < col.length; i++) col[i] = cle(pts[((col[i] & 16383) + LIBRES) * 3 + 1], col[i] & 16383);
      col.sort();
    }
    for (let i = 0; i < n; i++) { const o = ((cles[i] & 16383) + LIBRES) * 3; sortie.set(pts.subarray(o, o + 3), (i + LIBRES) * 3); }
    return sortie;
  }

  /* Points d'une forme : x, y (de -1 à 1, centrés) et bord (1 sur le contour, vers 0 en s'en éloignant). */
  const lues = {};
  function lire(nom) {
    if (lues[nom]) return lues[nom];
    courbe = courbe || hilbert();
    const c2 = document.createElement("canvas"); c2.width = c2.height = T;
    const c = c2.getContext("2d", { willReadFrequently: true });
    c.scale(T / 420, T / 420); c.fillStyle = c.strokeStyle = "#fff"; c.lineCap = c.lineJoin = "round";
    FORMES[nom](c);
    const px = c.getImageData(0, 0, T, T).data, poids = new Float32Array(T * T), dist = new Float32Array(T * T);
    let total = 0, g = T, d = 0, h = T, b = 0;
    // Distance au contour, en deux passes. Les points se serrent près du bord : la forme reste nette.
    const M = T - 1, D = 1.414;
    for (let y = 1; y < M; y++) for (let x = 1, q = y * T + 1; x < M; x++, q++)
      if (px[q * 4 + 3] > 40) dist[q] = Math.min(dist[q - 1] + 1, dist[q - T] + 1, dist[q - T - 1] + D, dist[q - T + 1] + D);
    for (let y = M - 1; y > 0; y--) for (let x = M - 1, q = y * T + x; x > 0; x--, q--) {
      if (!dist[q]) continue;
      const v = dist[q] = Math.min(dist[q], dist[q + 1] + 1, dist[q + T] + 1, dist[q + T + 1] + D, dist[q + T - 1] + D);
      total += poids[q] = px[q * 4 + 3] / 255 * (v < 1.2 ? 4 : .5 + 1.3 * Math.exp((1 - v) / 7));
      if (x < g) g = x; if (x > d) d = x; if (y < h) h = y; if (y > b) b = y;
    }
    const demi = Math.max(d - g, b - h) / 2 + 1, cx = (g + d + 1) / 2, cy = (h + b + 1) / 2;
    const pts = new Float32Array(N * 3), pas = total / (N - LIBRES);
    let i = LIBRES, somme = 0, but = pas * .5;
    for (let k = 0; k < courbe.length && i < N; k++) {
      const q = courbe[k], w = poids[q];
      if (!w) continue;
      somme += w;
      while (but <= somme && i < N) {
        const bord = dist[q] < 1.2;
        pts[i * 3] = (q % T + (bord ? .5 : hasard()) - cx) / demi;
        pts[i * 3 + 1] = (Math.floor(q / T) + (bord ? .5 : hasard()) - cy) / demi;
        pts[i * 3 + 2] = bord ? 1 : .7 * Math.exp((1 - dist[q]) / 7);
        i++; but += pas;
      }
    }
    for (; i < N; i++) pts.copyWithin(i * 3, LIBRES * 3, LIBRES * 3 + 3);   // arrondis : le dernier point peut manquer
    return lues[nom] = { pts: ranger(pts), larg: (d - g + 2) / 2 / demi, haut: (b - h + 2) / 2 / demi };
  }

  /* ---------- programme ---------- */
  const VS = `
    attribute vec3 aDe, aVers; attribute vec4 aSort;
    uniform vec2 uVue, uCentre, uSouris, uAngle; uniform vec4 uZones[${ZONES}];
    uniform float uT, uTemps, uTaille, uDpr, uEntree, uForce;
    varying float vA, vD;
    void main() {
      float r = aSort.x, r2 = aSort.y, r3 = aSort.z, libre = aSort.w;
      /* Passage d'une forme a l'autre : chaque point part a son heure et suit une courbe. */
      float k = smoothstep(0., 1., clamp(uT * 1.45 - r * .45, 0., 1.)), vol = sin(k * 3.1416);
      vec3 p = mix(aDe, aVers, k);
      vec2 trajet = aVers.xy - aDe.xy;
      p.xy += vec2(-trajet.y, trajet.x) * vol * (.1 + r3 * .3);
      float ent = 1. - pow(1. - clamp(uEntree * 1.35 - r * .35, 0., 1.), 3.);
      vec2 dir = vec2(cos(r2 * 6.2831), sin(r2 * 6.2831));
      p.xy += dir * (1. - ent) * (.12 + r3 * .75);
      /* L'interieur coule doucement, le contour bouge a peine : la forme reste nette. */
      p.xy += vec2(sin(uTemps * .9 + r * 40. + p.y * 3.), cos(uTemps * .8 + r2 * 40. + p.x * 3.)) * mix(.013, .003, p.z);
      /* Une lumiere traverse la forme, de gauche a droite. */
      float passage = p.x * .85 + p.y * .4 - (mod(uTemps * .5, 4.2) - 2.1);
      float eclat = exp(-passage * passage * 16.) * ent;
      p.xy += dir * eclat * .012;
      /* Quelques points se detachent, s'eloignent et s'eteignent. */
      float brume = step(.935, r3), vie = fract(uTemps * (.05 + r * .05) + r2 * 9.);
      p.xy += brume * (dir * vie * (.1 + r * .32) + vec2(0., -vie * .1));
      /* Volume : le contour est au milieu, l'interieur bombe devant et derriere ; la forme tourne un peu. */
      float z = (1. - p.z) * (r < .5 ? -1. : 1.) * .13;
      vec2 cs = cos(uAngle), sn = sin(uAngle);
      float x1 = p.x * cs.x + z * sn.x, z1 = z * cs.x - p.x * sn.x;
      float y1 = p.y * cs.y - z1 * sn.y, z2 = z1 * cs.y + p.y * sn.y;
      float pres = 1. / (1. + z2 * .32);
      vec2 px = uCentre + vec2(x1, y1) * pres * uTaille;
      float lum = mix(.44, .92, p.z) + r3 * .2 - (p.x + p.y) * .1 - z2 * .5 + eclat * .75;
      float d = (mix(1.25 + r * .5, 1.75, p.z) + eclat * .7) * pres;
      lum = mix(lum, .6 * (1. - vie) * smoothstep(0., .12, vie), brume);
      if (libre > .5) {
        px = mod(vec2(r, fract(r * 91.7 + r2)) * uVue + (vec2(r2, r3) - .5) * 16. * uTemps, uVue + 20.) - 10.;
        lum = .16 + r3 * .26; d = 1.1 + r2 * .9;
      }
      /* Les points s'ecartent de la souris, puis reviennent. */
      vec2 ec = px - uSouris; float l2 = dot(ec, ec);
      px += ec / max(sqrt(l2), 1.) * exp(-l2 / 9000.) * 30.;
      float a = 1.;
      for (int i = 0; i < ${ZONES}; i++) a = min(a, smoothstep(4., 64., length(max(abs(px - uZones[i].xy) - uZones[i].zw, 0.))));
      vA = lum * (.86 + .14 * sin(uTemps * (.6 + r2 * 1.1) + r * 50.)) * ent * mix(.07, 1., a) * mix(uForce, 1., libre);
      vD = d * uDpr;
      gl_PointSize = vD + 1.;
      gl_Position = vec4(px.x / uVue.x * 2. - 1., 1. - px.y / uVue.y * 2., 0., 1.);
    }`;
  const FS = `
    precision mediump float; varying float vA, vD;
    void main() { gl_FragColor = vec4(clamp((vD + 1.) * (.5 - length(gl_PointCoord - .5)), 0., 1.) * vA); }`;

  let U, A, tampons;
  function programme() {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([type, source]) => {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    return p;
  }
  function preparer(p) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "programme");
    gl.useProgram(p);
    U = {}; ["uVue", "uCentre", "uSouris", "uAngle", "uZones", "uT", "uTemps", "uTaille", "uDpr", "uEntree", "uForce"].forEach(n => { U[n] = gl.getUniformLocation(p, n); });
    A = {}; ["aDe", "aVers", "aSort"].forEach(n => { A[n] = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(A[n]); });
    tampons = {};
    const sort = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { sort[i * 4] = hasard(); sort[i * 4 + 1] = hasard(); sort[i * 4 + 2] = hasard(); sort[i * 4 + 3] = i < LIBRES ? 1 : 0; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, sort, gl.STATIC_DRAW);
    gl.vertexAttribPointer(A.aSort, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  }
  function tampon(nom) {
    if (!tampons[nom]) { tampons[nom] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampons[nom]); gl.bufferData(gl.ARRAY_BUFFER, lire(nom).pts, gl.STATIC_DRAW); }
    return tampons[nom];
  }

  /* ---------- mesures : sections et textes, en coordonnées de la page ---------- */
  let L = 0, H = 0, dpr = 1, ciel = 0, fin = 0, sections = [], aMesurer = false;

  function textes(section) {
    const marques = section.querySelectorAll("[data-calme]"), r = [], plage = document.createRange();
    const garder = b => { if (b.width > 2 && b.height > 2) r.push({ g: b.left, d: b.right, h: b.top + scrollY, b: b.bottom + scrollY }); };
    if (marques.length) { marques.forEach(e => garder(e.getBoundingClientRect())); return r; }
    const w = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode;
      if (!n.data.trim() || n.parentElement.closest(".fenetre, .carte, details:not([open]) > :not(summary)")) continue;   // fond opaque ou réponse repliée
      plage.selectNodeContents(n); garder(plage.getBoundingClientRect());
    }
    section.querySelectorAll(".b").forEach(e => { if (!e.closest(".fenetre, .carte")) garder(e.getBoundingClientRect()); });
    return r;
  }
  /* Réunit les textes proches tant que le rectangle commun reste bien rempli. */
  function reunir(r) {
    const aire = z => (z.d - z.g) * (z.b - z.h), sortie = [];
    r.sort((a, b) => a.h - b.h).forEach(z => {
      for (const s of sortie) {
        if (z.h - s.b > 70) continue;
        const u = { g: Math.min(s.g, z.g), d: Math.max(s.d, z.d), h: Math.min(s.h, z.h), b: Math.max(s.b, z.b) };
        if (aire(u) < 1.4 * (aire(s) + aire(z))) { Object.assign(s, u); return; }
      }
      sortie.push({ ...z });
    });
    return sortie;
  }

  function mesurer() {
    aMesurer = false;
    L = toile.clientWidth || innerWidth; H = toile.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (L * H)));
    const l = Math.round(L * dpr), h = Math.round(H * dpr);
    if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
    gl.viewport(0, 0, l, h);
    fin = racine.scrollHeight - H * .5;
    const mobile = petit.matches, barre = document.querySelector(".barre"), haute = barre ? barre.offsetHeight : 0;
    ciel = haute + 24;
    sections = [...document.querySelectorAll("[data-forme]")].map((e, i) => {
      const b = e.getBoundingClientRect(), d = e.dataset, t = textes(e);
      const lu = (n, defaut) => { const v = parseFloat((mobile && d["m" + n]) || d[n.toLowerCase()]); return isNaN(v) ? defaut : v; };
      const s = { forme: FORMES[d.forme] ? d.forme : "reseau", haut: b.top + scrollY, x: lu("X", .5) * L, y: lu("Y", .5) * H, demi: lu("Taille", .36) * Math.min(L, H), force: lu("Force", .8), bas: Math.min(H - 24, i ? H : b.bottom + scrollY - 16), zones: reunir(t) };
      e.querySelectorAll(".fenetre, .carte").forEach(f => { const q = f.getBoundingClientRect(); if (q.width) t.push({ g: q.left, d: q.right, h: q.top + scrollY, b: q.bottom + scrollY }); });
      // La forme se range dans la place libre quand la section est bien en vue : à côté des textes et des fenêtres, sinon au-dessus.
      const derniere = !mobile && !e.nextElementSibling;   // vue avec le pied de page, tout en bas
      const repos = i ? Math.max(0, (derniere ? fin : Math.min(s.haut + (b.height - haute) / 2, fin)) - H / 2) : 0, vus = t.filter(z => z.h < repos + H && z.b > repos);
      if (i && !e.nextElementSibling) s.arret = repos;   // au-delà, la dernière forme suit la page : son texte ne passe pas dessus
      if (!vus.length) return s;
      const g = Math.min(...vus.map(z => z.g)), d2 = Math.max(...vus.map(z => z.d)), marge = Math.max(28, Math.min(g, L - d2));
      const dessus = [ciel, Math.min(...vus.map(z => z.h)) - repos - (H < 780 ? 26 : 44)], cote = s.x >= L / 2 ? [d2 + 60, L - marge] : [marge, g - 60];
      if (s.y < H / 2 && dessus[1] - dessus[0] > 80) s.dessus = dessus;
      if (cote[1] - cote[0] > 220 && (mobile ? !s.dessus && L > H : Math.abs(s.x / L - .5) > .1)) s.cote = cote;
      return s;
    });
    // Le passage d'une section à l'autre se fait autour de leur bord, sans déborder sur les suivantes,
    // et jamais avant d'avoir commencé à défiler.
    sections.forEach((s, i) => {
      if (!i) return;
      const m = Math.min(H * .36, (s.haut - sections[i - 1].haut) / 2, sections[i + 1] ? (sections[i + 1].haut - s.haut) / 2 : 1e9);
      s.a = Math.max(s.haut - m, i > 1 ? sections[i - 1].z : H * .5); s.z = Math.max(s.a + 1, Math.min(Math.max(s.haut + m, s.a + m), fin));
    });
  }
  function place(s) {
    if (s.pose) return s;
    const caler = (axe, [a, b], part) => { s.demi = Math.min(s.demi, (b - a) / 2 / part); s[axe] = Math.min(Math.max(s[axe], a + s.demi * part), b - s.demi * part); };
    const f = lire(s.forme);
    // La forme qui tourne prend un peu plus de place.
    if (s.cote) { caler("x", s.cote, f.larg * 1.06); caler("y", [ciel, s.bas], f.haut * 1.1); }
    else if (s.dessus) caler("y", s.dessus, f.haut * 1.1);
    s.pose = true;
    return s;
  }

  /* Rang fractionnaire de la section vue : 0 = la première, 1.5 = à mi-chemin entre la 2e et la 3e. */
  function rang() {
    const y = scrollY + H * .5;
    for (let i = sections.length - 1; i > 0; i--) {
      if (y >= sections[i].z) return i;
      if (y > sections[i].a) return i - 1 + (y - sections[i].a) / (sections[i].z - sections[i].a);
    }
    return 0;
  }

  /* ---------- dessin ---------- */
  let s = 0, temps = 0, entree = 0, debut = 0, avant = 0, butAvant = 0, vitesse = 0, voile = 1, lentes = 0, demande = 0, vivant = false;
  const entre = (a, b, t) => a + (b - a) * t, doux = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const zones = new Float32Array(ZONES * 4);
  // Souris en pixels (x, y) et en direction depuis le centre (tx, ty, de -1 à 1) ; v* est la valeur visée.
  const loin = -1e4, souris = { x: loin, y: loin, vx: loin, vy: loin, tx: 0, ty: 0, vtx: 0, vty: 0 };

  function placerZones(i, j) {
    zones.fill(-1e5);                                  // demi-taille négative : zone sans effet
    let n = 0;
    const bas = scrollY + H + 70, haut = scrollY - 70;
    for (let k = Math.max(0, i - 1); k <= Math.min(sections.length - 1, j + 1); k++) for (const z of sections[k].zones) {
      if (n === ZONES || z.b < haut || z.h > bas) continue;
      zones.set([(z.g + z.d) / 2, (z.h + z.b) / 2 - scrollY, (z.d - z.g) / 2, (z.b - z.h) / 2], 4 * n++);
    }
    gl.uniform4fv(U.uZones, zones);
  }

  function dessiner() {
    const i = Math.min(sections.length - 1, Math.floor(s)), j = Math.min(sections.length - 1, i + 1);
    const a = place(sections[i]), b = place(sections[j]), e = doux(0, 1, s - i);
    const de = tampon(a.forme), vers = tampon(b.forme);
    gl.bindBuffer(gl.ARRAY_BUFFER, de); gl.vertexAttribPointer(A.aDe, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, vers); gl.vertexAttribPointer(A.aVers, 3, gl.FLOAT, false, 0, 0);
    placerZones(i, j);
    const y = q => q.y - Math.max(0, scrollY - (q.arret === undefined ? scrollY : q.arret));
    gl.uniform2f(U.uVue, L, H); gl.uniform2f(U.uCentre, entre(a.x, b.x, e), entre(y(a), y(b), e));
    gl.uniform1f(U.uTaille, entre(a.demi, b.demi, e));
    gl.uniform1f(U.uForce, entre(a.force, b.force, e) * voile * (a.forme === b.forme ? 1 : 1 - .2 * Math.sin(e * Math.PI)));
    gl.uniform2f(U.uSouris, souris.x, souris.y);
    // Balancement lent, plus un peu du côté de la souris.
    gl.uniform2f(U.uAngle, Math.sin(temps * .55) * .3 + souris.tx * .22, Math.sin(temps * .4) * .12 - souris.ty * .14);
    gl.uniform1f(U.uT, s - i); gl.uniform1f(U.uTemps, temps); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uEntree, entree);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
  }

  function image(maintenant) {
    demande = 0;
    if (!vivant) return;
    const mesure = aMesurer; if (mesure) mesurer();
    if (!sections.length) return;
    const but = rang();
    if (calme.matches) {   // image fixe, redessinée au défilement : une forme s'efface, la suivante apparaît
      s = Math.round(but); entree = 1; temps = 0; souris.x = souris.y = loin; souris.tx = souris.ty = 0; voile = doux(0, .3, Math.abs(but - Math.floor(but) - .5)); dessiner(); return;
    }
    const ecart = maintenant - avant, pose = entree === 1 && s === but && but === butAvant && voile === 1;
    if (pose && !mesure && petit.matches && ecart < 30) { relancer(); return; }   // téléphone au repos : 30 images par seconde, pour la batterie
    debut = debut || maintenant;
    const dt = avant ? Math.min(1, ecart / 1000) : 0; avant = maintenant;
    temps += Math.min(dt, .1); entree = Math.min(1, (maintenant - debut) / ENTREE);
    const f = 1 - Math.exp(-dt * 9), g = 1 - Math.exp(-dt * 3);
    souris.x += (souris.vx - souris.x) * f; souris.y += (souris.vy - souris.y) * f;
    souris.tx += (souris.vtx - souris.tx) * g; souris.ty += (souris.vty - souris.ty) * g;
    s += (but - s) * (1 - Math.exp(-dt * 7)); if (Math.abs(but - s) < .001) s = but;
    // Grand saut dans la page : la forme pâlit puis revient, au lieu de traverser toutes les autres.
    vitesse = dt ? entre(vitesse, Math.abs(but - butAvant) / dt, 1 - Math.exp(-dt * 12)) : 0; butAvant = but;
    const vise = Math.abs(but - s) > 1.1 ? 0 : 1 - doux(2.5, 5, vitesse);
    voile = entre(voile, vise, 1 - Math.exp(-dt * (vise < voile ? 16 : 7)));
    if (voile < .15) s = but;
    if (voile > .995 && vise === 1) voile = 1;
    dessiner();
    // Machine trop lente pour animer le fond : il reste fixe et ne se redessine qu'au défilement.
    lentes = pose ? (ecart > 110 ? lentes + 1 : 0) : lentes;
    if (!pose || lentes < 12) relancer();
  }
  function relancer() { if (vivant && !demande && !document.hidden) demande = requestAnimationFrame(image); }
  function remesurer() { aMesurer = true; relancer(); }

  let essai = 0;
  function demarrer() {
    const moi = ++essai, p = programme(), parallele = gl.getExtension("KHR_parallel_shader_compile");
    racine.classList.remove("sans-gl"); mesurer();
    if (!sections.length) return;
    lire(sections[Math.round(rang())].forme);
    // Le navigateur prépare le programme de son côté : la page reste libre pendant ce temps.
    (function attendre() {
      if (moi !== essai) return;
      if (parallele && !gl.isContextLost() && !gl.getProgramParameter(p, parallele.COMPLETION_STATUS_KHR)) { setTimeout(attendre, 10); return; }
      try { preparer(p); } catch (e) { racine.classList.add("sans-gl"); return; }
      vivant = true; s = butAvant = rang(); toile.classList.add("pret"); relancer();
      // Les autres formes de la page sont préparées pendant les temps morts.
      const reste = [...new Set(sections.map(q => q.forme))], plusTard = window.requestIdleCallback || (f => setTimeout(f, 200));
      (function suite() { plusTard(() => { if (!vivant || moi !== essai || !reste.length) return; tampon(reste.shift()); suite(); }); })();
    })();
  }

  addEventListener("scroll", relancer, { passive: true });
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch" || calme.matches) return;
    souris.vx = e.clientX; souris.vy = e.clientY; souris.vtx = e.clientX / L * 2 - 1; souris.vty = e.clientY / H * 2 - 1;
    if (souris.x === loin) { souris.x = souris.vx; souris.y = souris.vy; }
  }, { passive: true });
  racine.addEventListener("pointerleave", () => { souris.x = souris.y = souris.vx = souris.vy = loin; souris.vtx = souris.vty = 0; });
  document.addEventListener("visibilitychange", () => { avant = 0; lentes = 0; relancer(); });
  calme.addEventListener("change", () => { voile = 1; relancer(); });
  toile.addEventListener("webglcontextlost", e => { e.preventDefault(); vivant = false; essai++; toile.classList.remove("pret"); racine.classList.add("sans-gl"); });
  toile.addEventListener("webglcontextrestored", demarrer);
  // La hauteur de la page change (images, polices, FAQ ouverte) : tout est mesuré de nouveau, avant l'image suivante.
  new ResizeObserver(remesurer).observe(document.body);
  addEventListener("resize", remesurer);
  addEventListener("load", remesurer);
  demarrer();
})();
