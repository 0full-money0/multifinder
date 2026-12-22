/* Comportements du site : apparitions, étapes, salon d'essai, retour arrière, version en ligne. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const DEPOT = "0full-money0/multifinder-releases";
  const creer = (balise, classe, texte) => { const e = document.createElement(balise); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; };
  const icone = nom => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use");
    s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#" + nom); s.append(u); return s;
  };

  /* ---------- menu du téléphone ---------- */
  const barre = $(".barre"), menu = $("#menu"), ouvre = $("#ouvre-menu");
  if (menu && ouvre) {
    const ouvert = () => ouvre.getAttribute("aria-expanded") === "true";
    const etat = o => { ouvre.setAttribute("aria-expanded", o); ouvre.setAttribute("aria-label", o ? "Fermer le menu" : "Ouvrir le menu"); menu.classList.toggle("ouvert", o); barre.classList.toggle("ouverte", o); };
    ouvre.addEventListener("click", () => etat(!ouvert()));
    menu.addEventListener("click", e => { if (e.target.closest("a")) etat(false); });
    addEventListener("keydown", e => { if (e.key === "Escape" && ouvert()) { etat(false); ouvre.focus(); } });
    document.addEventListener("pointerdown", e => { if (ouvert() && !barre.contains(e.target)) etat(false); });
    barre.addEventListener("focusout", e => { if (ouvert() && e.relatedTarget && !barre.contains(e.relatedTarget)) etat(false); });
  }
  if (barre) { const f = () => barre.classList.toggle("posee", scrollY > 24); addEventListener("scroll", f, { passive: true }); f(); }

  /* ---------- molette : un cran mène à la partie suivante, bien cadrée (voulu, à garder) ----------
     Accueil : la page glisse d'un arrêt à l'autre. Une partie plus haute que l'écran a plusieurs arrêts.
     Guide et nouveautés, faits pour lire : la page glisse de la longueur du cran.
     Téléphone et pavé tactile gardent leur défilement ; au pavé, la page se cale toute seule à la fin. */
  {
    const calme = matchMedia("(prefers-reduced-motion: reduce)");
    const parties = $("#salons") ? [...document.querySelectorAll("main > *")] : [];
    const bas = () => document.documentElement.scrollHeight - innerHeight, borne = y => Math.max(0, Math.min(bas(), y));
    const placeDe = e => {   // arrêts d'une partie : son bord haut sous la barre, puis, si elle dépasse, jusqu'à son bord bas
      if (e === parties[parties.length - 1]) return [bas()];   // la dernière se voit avec le pied de page
      const b = e.getBoundingClientRect(), ciel = barre ? barre.offsetHeight : 0, libre = innerHeight - ciel;
      const haut = b.top + scrollY - ciel, reste = b.height - libre, n = reste > 24 ? Math.ceil(reste / (libre * .8)) : 0;
      return Array.from({ length: n + 1 }, (_, i) => haut + (n && reste * i / n));
    };
    const arrets = () => {
      const r = [0];
      parties.forEach(e => placeDe(e).forEach(y => { y = Math.round(borne(y)); if (y - r[r.length - 1] > 24) r.push(y); }));
      return r;
    };

    let vise = null, pos = 0, elan = 0, avant = 0, dernier = 0, raideur = 9, attente = 0, sens = 0;
    const lacher = () => { vise = null; elan = 0; };
    const glisser = t => {   // ressort sans rebond : départ et arrivée doux, même si la cible change en route
      if (vise === null) return;
      if (Math.abs(scrollY - pos) > 4) { lacher(); return; }   // la page a bougé autrement (lien, clavier, barre)
      const dt = Math.min(.05, Math.max(0, t - avant) / 1000); avant = t;
      const x = pos - vise, c = elan + raideur * x, f = Math.exp(-raideur * dt);
      pos = vise + (x + c * dt) * f; elan = (elan - raideur * c * dt) * f;
      if (Math.abs(vise - pos) < 1 && Math.abs(elan) < 40) { pos = vise; lacher(); }
      scrollTo({ top: pos, behavior: "instant" });
      if (vise !== null) requestAnimationFrame(glisser);
    };
    const aller = (y, r) => {
      const neuf = vise === null;
      raideur = r; vise = borne(y);
      if (neuf) { pos = scrollY; elan = 0; avant = performance.now(); requestAnimationFrame(glisser); }
    };
    const defile = e => {   // un bloc qui défile lui-même garde sa molette
      for (let n = e.target; n && n !== document.body && n.nodeType === 1; n = n.parentElement)
        if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true;
      return false;
    };
    const caler = () => {   // fin d'un défilement au pavé : on finit le mouvement si un arrêt est tout près devant, sans jamais revenir en arrière
      if (vise !== null) return;
      const d = Math.min(...arrets().map(y => (y - scrollY) * sens).filter(d => d > 2));
      if (d < innerHeight * .24) aller(scrollY + d * sens, 7);
    };
    addEventListener("wheel", e => {
      if (calme.matches || e.ctrlKey || e.shiftKey || e.defaultPrevented || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || defile(e)) return;
      const d = e.deltaMode === 1 ? e.deltaY * 34 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      if (Math.abs(d) < 50) { lacher(); sens = Math.sign(d); if (parties.length) { clearTimeout(attente); attente = setTimeout(caler, 180); } return; }   // pavé tactile
      e.preventDefault(); clearTimeout(attente);
      const y = vise === null ? scrollY : vise;
      if (!parties.length) { aller(y + d, 9); return; }
      const t = performance.now();
      if (t - dernier < 420) return;   // plusieurs crans d'un même geste comptent pour un
      dernier = t;
      const r = arrets(), suivant = d > 0 ? r.find(a => a > y + 20) : r.reverse().find(a => a < y - 20);
      aller(suivant === undefined ? (d > 0 ? bas() : 0) : suivant, 8.5);
    }, { passive: false });
    ["pointerdown", "keydown", "touchstart"].forEach(n => addEventListener(n, () => { clearTimeout(attente); lacher(); }, { passive: true }));
  }

  /* ---------- apparitions ---------- */
  const vus = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vu"); vus.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
  $$(".monte").forEach(e => vus.observe(e));

  /* ---------- étapes : au bureau, chaque titre devient un bouton qui change l'image ---------- */
  const etapes = $$("[data-etape]"), vues = $$("[data-vue]");
  if (etapes.length && vues.length) {
    const large = matchMedia("(min-width: 1001px)");
    const choisir = n => {
      etapes.forEach(e => { const o = e.dataset.etape === n, b = $("h3 button", e); e.classList.toggle("ici", o); if (b) b.setAttribute("aria-pressed", o); });
      vues.forEach(v => { const o = v.dataset.vue === n; v.classList.toggle("ici", o); v.setAttribute("aria-hidden", !o); });
    };
    const poser = () => {
      etapes.forEach(e => {
        const h = $("h3", e), t = h.textContent;
        if (!large.matches) { h.textContent = t; return; }
        const b = creer("button", "", t); b.type = "button"; b.addEventListener("click", () => choisir(e.dataset.etape)); h.replaceChildren(b);
      });
      choisir("1");
    };
    etapes.forEach(e => e.addEventListener("pointerenter", ev => { if (ev.pointerType === "mouse" && large.matches) choisir(e.dataset.etape); }));
    large.addEventListener("change", poser); poser();
  }

  /* ---------- salon d'essai ---------- */
  const salon = $("#salon");
  if (salon) {
    const ARRIVANTS = ["Théo", "Alex", "Pixel"];
    const DROITS = [["accepter", "Accepter"], ["expulser", "Expulser"], ["inviter", "Inviter"]];
    const PHRASES = {
      ouvert: "Tout le monde entre directement.",
      passe: "Il faut le mot de passe que tu as choisi.",
      demande: "Chaque joueur attend ton accord.",
    };
    const liste = $("#s-joueurs"), attente = $("#s-attente"), dit = $("#s-dit"), compte = $("#s-compte"), appel = $("#s-appel"), phrase = $("#s-phrase");
    let acces = "demande", suivant = 0, joueurs = [], demandes = [], arrive = null, ouvertDe = null;
    const parler = t => { dit.textContent = t; };
    const bouton = (texte, classe, fait, ic) => { const b = creer("button", "b " + classe); b.type = "button"; if (ic) b.append(icone(ic)); b.append(texte); b.addEventListener("click", fait); return b; };
    // Au clavier, la page suit le focus ; à la souris ou au doigt, elle ne bouge pas.
    const viser = (e, cible) => { if (cible) cible.focus({ preventScroll: e.detail > 0 }); };
    const apresDemande = e => viser(e, $(".b.plein", attente) || appel);
    const nommer = (b, nom) => { b.setAttribute("aria-label", nom); return b; };
    const pastille = n => { const p = creer("span", "pastille", n.slice(0, 2).toUpperCase()); p.setAttribute("aria-hidden", "true"); return p; };

    function dessiner() {
      attente.replaceChildren(...demandes.map(n => {
        const l = creer("li", "ligne" + (n === arrive ? " neuve" : "")), t = creer("span", "qui"); t.append(creer("b", "", n), creer("small", "", "veut rejoindre"));
        const a = creer("span", "actes");
        a.append(nommer(bouton("Refuser", "fin", e => { demandes = demandes.filter(x => x !== n); dessiner(); parler(`Demande refusée : ${n}.`); apresDemande(e); }), `Refuser ${n}`),
          nommer(bouton("Accepter", "plein", e => { demandes = demandes.filter(x => x !== n); entrer(n); apresDemande(e); }), `Accepter ${n}`));
        l.append(pastille(n), t, a); return l;
      }));
      attente.hidden = !demandes.length; arrive = null;
      liste.replaceChildren(...[{ nom: "Toi", hote: true, droits: [] }, ...joueurs].map(j => {
        const l = creer("li", "ligne" + (j.neuf ? " neuve" : "")), t = creer("span", "qui"); j.neuf = false;
        t.append(creer("b", "", j.nom), creer("small", "", j.hote ? "Hôte du salon" : j.droits.length ? "Peut " + j.droits.join(", ") : "Joueur"));
        l.append(pastille(j.nom), t);
        if (!j.hote) {
          const a = creer("span", "actes"), d = bouton("Droits", "fin", e => { ouvertDe = ouvertDe === j.nom ? null : j.nom; dessiner(); viser(e, $(`[data-de="${j.nom}"]`)); });
          d.dataset.de = j.nom; d.setAttribute("aria-expanded", ouvertDe === j.nom); d.setAttribute("aria-label", `Droits, ${j.nom}`);
          a.append(d); l.append(a);
          if (ouvertDe === j.nom) {
            const z = creer("div", "droits");
            DROITS.forEach(([c, nom]) => {
              const b = bouton(nom, "case", e => { j.droits = j.droits.includes(c) ? j.droits.filter(x => x !== c) : [...j.droits, c]; dessiner(); viser(e, $(`[data-droit="${j.nom}-${c}"]`)); });
              b.dataset.droit = `${j.nom}-${c}`; b.setAttribute("aria-pressed", j.droits.includes(c)); z.append(b);
            });
            z.append(bouton("Le faire sortir", "case", e => { joueurs = joueurs.filter(x => x !== j); ouvertDe = null; dessiner(); parler(`Joueur sorti du salon : ${j.nom}.`); viser(e, appel); }));
            l.append(z);
          }
        }
        return l;
      }));
      compte.textContent = joueurs.length + 1;
      appel.disabled = false;
    }
    function entrer(n, avant = "") { joueurs.push({ nom: n, droits: [], neuf: true }); dessiner(); parler(`${avant}Dans le salon : ${n}. Son jeu se lance.`); }
    function arrivee() {
      const pris = [...joueurs.map(j => j.nom), ...demandes];
      const libres = ARRIVANTS.filter(n => !pris.includes(n));
      if (!libres.length) { parler("Tout le monde est là."); return; }
      const n = libres[suivant++ % libres.length];
      if (acces === "demande") { demandes.push(n); arrive = n; dessiner(); parler(`Demande pour entrer : ${n}.`); return; }
      entrer(n, acces === "passe" ? "Bon mot de passe. " : "");
    }
    $$('input[name="acces"]', salon).forEach(r => r.addEventListener("change", () => {
      acces = r.value; phrase.textContent = PHRASES[acces];
      // Comme dans l'app : « Ouvert » fait entrer ceux qui attendent, « Mot de passe » les laisse en attente.
      if (acces === "ouvert" && demandes.length) { const l = demandes; demandes = []; l.forEach(n => entrer(n)); parler(`Le salon est ouvert, dans le salon : ${l.join(", ")}.`); }
    }));
    appel.addEventListener("click", arrivee);
    joueurs = [{ nom: "Maya", droits: ["accepter"] }]; demandes = ["Théo"]; phrase.textContent = PHRASES[acces]; dessiner(); parler("Demande pour entrer : Théo.");
  }

  /* ---------- retour arrière ---------- */
  const fichiers = $("#fichiers"), bascule = $("#bascule");
  if (fichiers && bascule) bascule.addEventListener("click", () => {
    const rendu = fichiers.classList.toggle("rendu");
    $$("li", fichiers).forEach(l => { $(".etat", l).textContent = l.dataset[rendu ? "apres" : "avant"]; });
    $("span", bascule).textContent = rendu ? "Préparer à nouveau" : "Restaurer les fichiers d'origine";
    $("#f-dit").textContent = rendu ? "Le jeu est comme avant MultiFinder." : "Le jeu est prêt pour le multijoueur.";
  });

  /* ---------- copier ---------- */
  async function copier(b, texte) {
    const t = $("span", b) || b, avant = b.dataset.texte || (b.dataset.texte = t.textContent);
    try { await navigator.clipboard.writeText(texte); t.textContent = "Copié"; } catch (e) { t.textContent = "Copie refusée"; }
    clearTimeout(b._t); b._t = setTimeout(() => { t.textContent = avant; }, 1800);
  }
  $$("[data-copie]").forEach(b => b.addEventListener("click", () => copier(b, b.dataset.copie || location.href.split("#")[0])));

  /* ---------- sur un téléphone ou un Mac : dire qu'il faut un PC Windows ---------- */
  if (!/Windows/.test(navigator.userAgent)) document.documentElement.classList.add("pas-windows");

  /* ---------- version en ligne (latest.json, le même fichier que lit l'app) ---------- */
  const v = $$("[data-version]");
  if (v.length) fetch(`https://raw.githubusercontent.com/${DEPOT}/main/latest.json`).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !/^\d+(\.\d+){0,3}$/.test(j.version)) return;
    v.forEach(e => { e.textContent = `Version ${j.version}`; });
    const s = $("#empreinte");
    if (s && /^[0-9a-f]{64}$/.test(j.sha256)) { $("code", s).textContent = j.sha256; $("button", s).dataset.copie = j.sha256; s.hidden = false; }
  }).catch(() => { /* hors ligne : le texte de la page reste */ });

  /* ---------- nouveautés : la page garde ses notes, une version sortie depuis est ajoutée en haut ---------- */
  const notes = $("#versions");
  if (notes) fetch(`https://api.github.com/repos/${DEPOT}/releases?per_page=100`).then(r => r.ok ? r.json() : null).then(l => {
    // Le même dépôt sert aussi aux apps de la Bibliothèque : seules les étiquettes vX.Y.Z sont MultiFinder.
    const sorties = (Array.isArray(l) ? l : []).filter(r => !r.draft && !r.prerelease && /^v\d+(\.\d+){1,3}$/.test(r.tag_name));
    const connue = sorties.findIndex(r => document.getElementById(r.tag_name)), nouvelles = sorties.slice(0, Math.max(0, connue));
    if (!nouvelles.length) return;
    $$(".puce", notes).forEach(x => { x.hidden = true; });
    notes.prepend(...nouvelles.map((r, i) => {
      const a = creer("article", "version"), h = creer("header"), titre = creer("h2", "", r.tag_name.slice(1)); a.id = r.tag_name;
      const d = new Date(r.published_at), t = creer("time", "", d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })); t.dateTime = r.published_at;
      h.append(titre, t); if (!i) h.append(creer("span", "puce", "Dernière version"));
      const c = creer("div", "notes"); let ul = null;
      String(r.body || "").split(/\r?\n/).map(x => x.trim()).forEach(x => {
        const m = x.match(/^[-*]\s+(.*)/);
        if (m) { if (!ul) { ul = creer("ul"); c.append(ul); } ul.append(creer("li", "", m[1])); return; }
        ul = null; if (x && !/^#*\s*MultiFinder [\d.]+$/.test(x) && !/^Pour installer/.test(x)) c.append(creer("p", "", x.replace(/^#+\s*/, "")));
      });
      a.append(h, c); return a;
    }));
  }).catch(() => { /* la page garde les notes écrites */ });

  /* ---------- sommaire du guide ---------- */
  const liens = $$("#sommaire a");
  if (liens.length) {
    const o = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) liens.forEach(a => { if (a.hash === "#" + e.target.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }), { rootMargin: "-20% 0px -70% 0px" });
    $$(".chapitre").forEach(c => o.observe(c));
  }
})();
