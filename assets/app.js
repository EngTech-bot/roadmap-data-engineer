/* Application Roadmap Data Engineer — fonctionne hors ligne (file://), sans dépendance externe. */
(function () {
  'use strict';
  var R = window.REF;
  var main = document.getElementById('main');
  if (!R) { main.innerHTML = '<p class="warn">Données introuvables : vérifiez que le dossier <code>data/</code> accompagne index.html.</p>'; return; }
  var C = R.competences, CID = {}, DOM = {};
  C.forEach(function (c) { CID[c.id] = c; });
  R.domaines.forEach(function (d) { DOM[d.id] = d; });
  var PROFILS = ['Junior', 'Confirmé', 'Senior', 'Lead'];
  var NIV = ['Non attendu', 'N1 Comprendre', 'N2 Appliquer', 'N3 Concevoir', 'N4 Optimiser'];
  var BADGE = { prerequis: 'PRÉ', socle: 'SOC', recommandee: 'REC', specialisee: 'SPÉ', avancee: 'AVA' };
  var DOTS = { 'Fort': '●●●', 'Modéré': '●●○', 'Limité': '●○○' };
  var STORE = 'roadmapDE_autoeval_v1';
  var SCHEMAS = window.SCHEMAS || [];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function fr(x) { return String(x).replace('.', ','); }

  // index de recherche
  C.forEach(function (c) {
    c._txt = norm([c.id, c.intitule, c.definition, c.outils, c.domaine_nom, c.sous_domaine,
      c.notions.map(function (n) { return n.notion + ' ' + n.sous_notions.join(' '); }).join(' '),
      c.savoir_faire.join(' ')].join(' '));
  });
  // successeurs
  var NEXT = {};
  R.dependances.forEach(function (e) { if (e.type !== 'complementaire') { (NEXT[e.source] = NEXT[e.source] || []).push({ id: e.cible, type: e.type }); } });

  function compCard(c, extra) {
    var d = DOM[c.domaine];
    return '<a class="comp cat-' + c.categorie + '" href="#competence/' + c.id + '" data-id="' + c.id + '" style="--dc:' + d.couleur + '" ' + (extra || '') +
      ' title="' + esc(c.domaine_nom + ' — ' + c.categorie_nom + ' — preuve ' + c.niveau_preuve.toLowerCase()) + '">' +
      '<span class="meta">' + (c.statut === 'émergent' ? '<span class="star" title="Émergent">★</span>' : '') +
      '<span class="dots" title="Preuve ' + esc(c.niveau_preuve) + '">' + DOTS[c.niveau_preuve] + '</span><span class="badge" title="' + esc(c.categorie_nom) + '">' + BADGE[c.categorie] + '</span></span>' +
      '<span class="id">' + c.id + '</span><span class="t">' + esc(c.intitule) + '</span></a>';
  }
  function legend() {
    return '<div class="legend" aria-label="Légende">' +
      '<span><span class="badge">PRÉ</span> Prérequis (bordure pointillée)</span><span><span class="badge">SOC</span> Socle (bordure épaisse)</span>' +
      '<span><span class="badge">REC</span> Recommandée</span><span><span class="badge">SPÉ</span> Spécialisée (tirets)</span><span><span class="badge">AVA</span> Avancée (double)</span>' +
      '<span>●●● Preuve forte</span><span>●●○ modérée</span><span>●○○ limitée</span><span><span class="star">★</span> Émergent</span></div>' +
      '<div class="legend">' + R.domaines.map(function (d) { return '<span><i class="sw" style="background:' + d.couleur + '"></i>' + d.id + ' ' + esc(d.nom) + '</span>'; }).join('') + '</div>';
  }
  function opt(v, l, sel) { return '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(l) + '</option>'; }

  // ---------- filtres partagés
  var F = { dom: '', cat: '', prof: '', min: '1', spec: '', statut: '', preuve: '' };
  function filtersHTML() {
    return '<form class="filters" id="filters" onsubmit="return false">' +
      '<label>Domaine<select data-f="dom">' + opt('', 'Tous', F.dom) + R.domaines.map(function (d) { return opt(d.id, d.id + ' ' + d.nom, F.dom); }).join('') + '</select></label>' +
      '<label>Priorité (catégorie)<select data-f="cat">' + opt('', 'Toutes', F.cat) + Object.keys(R.categories).map(function (k) { return opt(k, R.categories[k].nom, F.cat); }).join('') + '</select></label>' +
      '<label>Profil<select data-f="prof">' + opt('', 'Tous', F.prof) + PROFILS.map(function (p) { return opt(p, p, F.prof); }).join('') + '</select></label>' +
      '<label>Niveau attendu min.<select data-f="min">' + [1, 2, 3, 4].map(function (n) { return opt(String(n), NIV[n], F.min); }).join('') + '</select></label>' +
      '<label>Spécialisation<select data-f="spec">' + opt('', 'Toutes', F.spec) + R.specialisations.map(function (s) { return opt(s.id, s.id + ' ' + s.nom, F.spec); }).join('') + '</select></label>' +
      '<label>Statut<select data-f="statut">' + opt('', 'Tous', F.statut) + opt('établi', 'Établi', F.statut) + opt('émergent', 'Émergent', F.statut) + '</select></label>' +
      '<label>Preuve<select data-f="preuve">' + opt('', 'Toutes', F.preuve) + ['Fort', 'Modéré', 'Limité'].map(function (p) { return opt(p, p, F.preuve); }).join('') + '</select></label>' +
      '<button type="button" id="resetFilters">Réinitialiser</button> <span class="small" id="countF"></span></form>';
  }
  function specOf(c) {
    var s = (c.specialisations || []).slice();
    R.specialisations.forEach(function (sp) { if (sp.socle.concat(sp.specifiques, sp.avancees).indexOf(c.id) >= 0 && s.indexOf(sp.id) < 0) s.push(sp.id); });
    return s;
  }
  function match(c) {
    if (F.dom && c.domaine !== F.dom) return false;
    if (F.cat && c.categorie !== F.cat) return false;
    if (F.prof && c.niveaux[F.prof] < +F.min) return false;
    if (F.spec && specOf(c).indexOf(F.spec) < 0) return false;
    if (F.statut && c.statut !== F.statut) return false;
    if (F.preuve && c.niveau_preuve !== F.preuve) return false;
    return true;
  }
  function bindFilters(apply) {
    var f = document.getElementById('filters');
    f.querySelectorAll('select').forEach(function (s) { s.addEventListener('change', function () { F[s.dataset.f] = s.value; apply(); }); });
    document.getElementById('resetFilters').addEventListener('click', function () { F = { dom: '', cat: '', prof: '', min: '1', spec: '', statut: '', preuve: '' }; f.querySelectorAll('select').forEach(function (s) { s.value = F[s.dataset.f]; }); apply(); });
    apply();
  }
  function applyDim(root) {
    var n = 0;
    root.querySelectorAll('.comp').forEach(function (el) { var ok = match(CID[el.dataset.id]); el.classList.toggle('dim', !ok); if (ok) n++; });
    var cf = document.getElementById('countF'); if (cf) cf.textContent = n + ' compétence(s) correspondante(s) sur ' + C.length;
  }
  // surlignage des prérequis au survol / focus
  function bindHighlight(root) {
    function on(id) {
      var c = CID[id];
      root.querySelectorAll('.comp').forEach(function (el) {
        var i = el.dataset.id;
        el.classList.toggle('hl-self', i === id);
        el.classList.toggle('hl-pre', c.prerequis_stricts.indexOf(i) >= 0);
        el.classList.toggle('hl-rec', c.prerequis_recommandes.indexOf(i) >= 0);
        el.classList.toggle('hl-next', (NEXT[id] || []).some(function (n) { return n.id === i; }));
      });
    }
    function off() { root.querySelectorAll('.comp').forEach(function (el) { el.classList.remove('hl-self', 'hl-pre', 'hl-rec', 'hl-next'); }); }
    root.querySelectorAll('.comp').forEach(function (el) {
      el.addEventListener('mouseenter', function () { on(el.dataset.id); });
      el.addEventListener('focus', function () { on(el.dataset.id); });
      el.addEventListener('mouseleave', off); el.addEventListener('blur', off);
    });
  }
  var HL_LEG = '<div class="legend"><span>Survol ou focus d\'une compétence :</span><span style="box-shadow:0 0 0 3px #b91c1c;padding:0 4px">prérequis strict</span><span style="box-shadow:0 0 0 3px #f59e0b;padding:0 4px">prérequis recommandé</span><span style="box-shadow:0 0 0 3px #15803d;padding:0 4px">compétence débloquée</span></div>';

  // ---------- vues
  var V = {};
  V.accueil = function () {
    var cc = {}; C.forEach(function (c) { cc[c.categorie] = (cc[c.categorie] || 0) + 1; });
    var pv = {}; C.forEach(function (c) { pv[c.niveau_preuve] = (pv[c.niveau_preuve] || 0) + 1; });
    var top = Object.keys(R.corpus.concepts).map(function (k) { return [k, R.corpus.concepts[k]]; }).sort(function (a, b) { return b[1].n - a[1].n; }).slice(0, 10);
    return '<h1>Roadmap et référentiel du métier de Data Engineer</h1>' +
      '<p class="lead">Référentiel construit à partir de l\'analyse de <strong>' + R.corpus.N_offres + ' offres d\'emploi réelles</strong> et de 18 sources de référence (référentiels, certifications, enquêtes, ouvrages). Les concepts passent avant les outils ; les technologies sont présentées comme des alternatives.</p>' +
      '<div class="grid">' +
      '<div class="card"><div class="kpi">' + C.length + '</div>compétences</div>' +
      '<div class="card"><div class="kpi">' + R.domaines.length + '</div>domaines</div>' +
      '<div class="card"><div class="kpi">' + R.parcours.length + '</div>étapes de parcours, ' + R.projets.length + ' projets</div>' +
      '<div class="card"><div class="kpi">' + R.corpus.N_offres + '</div>offres analysées (échantillon non représentatif)</div></div>' +
      '<h2>Par où commencer ?</h2><div class="grid">' +
      '<a class="card" href="#roadmap"><strong>Roadmap globale</strong><br><span class="small">Les 7 étapes, filtrables par domaine, priorité, niveau, spécialisation.</span></a>' +
      '<a class="card" href="#domaines"><strong>Roadmaps par domaine</strong><br><span class="small">Notions et sous-notions dépliables.</span></a>' +
      '<a class="card" href="#autoevaluation"><strong>Autoévaluation</strong><br><span class="small">Positionnez-vous, mesurez vos écarts, sauvegarde locale.</span></a>' +
      '<a class="card" href="#sources"><strong>Méthodologie et sources</strong><br><span class="small">Corpus, niveaux de preuve, limites.</span></a></div>' +
      '<h2>Répartition</h2><table><tr><th>Catégorie</th><th>Nombre</th></tr>' + Object.keys(R.categories).map(function (k) { return '<tr><td>' + esc(R.categories[k].nom) + '</td><td>' + (cc[k] || 0) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="small">Niveaux de preuve : fort ' + (pv['Fort'] || 0) + ', modéré ' + (pv['Modéré'] || 0) + ', limité ' + (pv['Limité'] || 0) + '.</p>' +
      '<h2>Concepts les plus cités dans les offres</h2><table><tr><th>Concept</th><th>Offres</th><th>% (N=' + R.corpus.N_offres + ')</th></tr>' +
      top.map(function (t) { return '<tr><td>' + esc(t[0]) + '</td><td>' + t[1].n + '</td><td>' + fr(t[1].pct) + ' %</td></tr>'; }).join('') + '</table>';
  };
  V.roadmap = function () {
    var h = '<h1>Roadmap globale</h1><p class="lead">Sept étapes ordonnées selon les prérequis stricts. Cliquez une compétence pour ouvrir sa fiche ; survolez-la pour voir ses prérequis.</p>' + filtersHTML() + legend() + HL_LEG + '<div id="rm">';
    R.parcours.forEach(function (e) {
      var cs = e.competences.map(function (i) { return CID[i]; });
      var L = cs.filter(function (_, i) { return i % 2 === 0; }), Rr = cs.filter(function (_, i) { return i % 2 === 1; });
      var pj = R.projets.filter(function (p) { return p.etape === e.id; });
      h += '<section class="stage" aria-label="' + esc(e.id + ' ' + e.nom) + '"><div>' + L.map(function (c) { return compCard(c); }).join('') + '</div>' +
        '<div class="axis"><span class="pill">' + e.id + ' — ' + esc(e.nom) + '</span><div class="obj">' + esc(e.objectif) + '</div>' +
        (pj.length ? '<div class="proj">Projets : ' + pj.map(function (p) { return '<a href="#parcours">' + p.id + ' ' + esc(p.nom) + '</a>'; }).join(', ') + '</div>' : '') + '</div>' +
        '<div>' + Rr.map(function (c) { return compCard(c); }).join('') + '</div></section>';
    });
    return h + '</div>';
  };
  V.roadmap.after = function () { var rm = document.getElementById('rm'); bindFilters(function () { applyDim(rm); }); bindHighlight(rm); };

  V.domaines = function (arg) {
    var h = '<h1>Roadmaps détaillées par domaine</h1><p class="lead">Dépliez un domaine puis une compétence pour voir ses notions, sous-notions et savoir-faire.</p>' +
      '<div class="toolbar"><button id="expAll">Tout déplier</button><button id="colAll">Tout replier</button></div>' + filtersHTML() + legend();
    R.domaines.forEach(function (d) {
      var cs = C.filter(function (c) { return c.domaine === d.id; });
      h += '<details class="dom" id="dom-' + d.id + '"' + (arg === d.id ? ' open' : '') + ' style="border-left:7px solid ' + d.couleur + '"><summary>' + d.id + ' — ' + esc(d.nom) + ' <span class="small">(' + cs.length + ' compétences)</span></summary><div class="inner"><p class="small">' + esc(d.description) + '</p>' +
        '<p><img class="arch-img" loading="lazy" src="assets/schemas/Roadmaps_Domaines/Roadmap_' + d.id + '.svg" alt="Schéma de la roadmap du domaine ' + esc(d.nom) + '" style="display:none" data-lazy></p>' +
        '<button class="showSvg" data-dom="' + d.id + '">Afficher le schéma du domaine</button>';
      var sd = null;
      cs.forEach(function (c) {
        if (c.sous_domaine !== sd) { sd = c.sous_domaine; h += '<h3>' + esc(sd) + '</h3>'; }
        h += '<details class="cd"><summary>' + compCard(c, 'onclick="event.preventDefault()" tabindex="-1"') + '</summary><div class="inner">' +
          '<p>' + esc(c.definition) + '</p><strong>Notions et sous-notions</strong><ul class="notions">' +
          c.notions.map(function (n) { return '<li>' + esc(n.notion) + (n.sous_notions.length ? ' : <span class="small">' + esc(n.sous_notions.join(', ')) + '</span>' : '') + '</li>'; }).join('') +
          '</ul><strong>Savoir-faire</strong><ul class="notions">' + c.savoir_faire.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
          '<p>Niveaux attendus : ' + PROFILS.map(function (p) { return p + ' <span class="lvl l' + c.niveaux[p] + '">' + c.niveaux[p] + '</span>'; }).join(' ') + '</p>' +
          '<a class="btn" href="#competence/' + c.id + '">Fiche complète</a></div></details>';
      });
      h += '</div></details>';
    });
    return h;
  };
  V.domaines.after = function () {
    var root = main;
    bindFilters(function () { applyDim(root); });
    document.getElementById('expAll').onclick = function () { root.querySelectorAll('details').forEach(function (d) { d.open = true; }); };
    document.getElementById('colAll').onclick = function () { root.querySelectorAll('details').forEach(function (d) { d.open = false; }); };
    root.querySelectorAll('.showSvg').forEach(function (b) { b.onclick = function () { var img = document.querySelector('#dom-' + b.dataset.dom + ' img'); var shown = img.style.display !== 'none'; img.style.display = shown ? 'none' : 'block'; b.textContent = shown ? 'Afficher le schéma du domaine' : 'Masquer le schéma du domaine'; }; });
  };

  V.competence = function (id) {
    var c = CID[id]; if (!c) return '<p class="warn">Compétence inconnue : ' + esc(id) + '</p>';
    var d = DOM[c.domaine];
    function links(ids) { return ids.length ? '<span class="chips">' + ids.map(function (i) { return '<a href="#competence/' + i + '">' + i + ' ' + esc(CID[i].intitule) + '</a>'; }).join('') + '</span>' : 'aucun'; }
    var o = c.offres;
    var nxt = (NEXT[id] || []).map(function (n) { return n.id; });
    return '<p class="small"><a href="#domaines/' + d.id + '">' + d.id + ' ' + esc(d.nom) + '</a> › ' + esc(c.sous_domaine) + '</p>' +
      '<h1 style="border-left:8px solid ' + d.couleur + ';padding-left:10px">' + c.id + ' — ' + esc(c.intitule) + '</h1>' +
      '<p><span class="chip">' + esc(c.categorie_nom) + '</span><span class="chip">Statut : ' + esc(c.statut) + '</span><span class="chip">Preuve : ' + esc(c.niveau_preuve) + ' ' + DOTS[c.niveau_preuve] + '</span><span class="chip">Étape ' + c.etape_parcours + '</span></p>' +
      '<table><tr>' + PROFILS.map(function (p) { return '<th>' + p + '</th>'; }).join('') + '</tr><tr>' + PROFILS.map(function (p) { return '<td><span class="lvl l' + c.niveaux[p] + '">' + c.niveaux[p] + '</span> ' + NIV[c.niveaux[p]] + '</td>'; }).join('') + '</tr></table>' +
      '<dl class="fiche">' +
      '<dt>Présence dans les offres</dt><dd>' + (o ? o.n + '/' + R.corpus.N_offres + ' offres (' + fr(o.pct) + ' %), dont ' + o.n_obligatoire + ' en exigence — concept mesuré : « ' + esc(o.concept) + ' »' : 'non mesurée directement (notion implicite)') + '</dd>' +
      '<dt>Définition</dt><dd>' + esc(c.definition) + '</dd><dt>Utilité professionnelle</dt><dd>' + esc(c.utilite) + '</dd>' +
      '<dt>Problèmes résolus</dt><dd>' + esc(c.problemes_resolus) + '</dd><dt>Contextes d\'utilisation</dt><dd>' + esc(c.contextes) + '</dd>' +
      '<dt>Notions et sous-notions</dt><dd><ul class="notions">' + c.notions.map(function (n) { return '<li>' + esc(n.notion) + (n.sous_notions.length ? ' : ' + esc(n.sous_notions.join(', ')) : '') + '</li>'; }).join('') + '</ul></dd>' +
      '<dt>Savoir-faire</dt><dd><ul class="notions">' + c.savoir_faire.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></dd>' +
      '<dt>Prérequis stricts</dt><dd>' + links(c.prerequis_stricts) + '</dd><dt>Prérequis recommandés</dt><dd>' + links(c.prerequis_recommandes) + '</dd>' +
      '<dt>Compétences associées</dt><dd>' + links(c.competences_associees) + '</dd><dt>Compétences débloquées</dt><dd>' + links(nxt) + '</dd>' +
      '<dt>Méthodes et bonnes pratiques</dt><dd>' + esc(c.methodes) + '</dd><dt>Outils possibles (exemples)</dt><dd>' + esc(c.outils) + '</dd>' +
      '<dt>Erreurs fréquentes</dt><dd>' + esc(c.erreurs_frequentes) + '</dd><dt>Exemple professionnel</dt><dd>' + esc(c.exemple) + '</dd>' +
      '<dt>Activité de validation</dt><dd>' + esc(c.activite_validation) + '</dd>' +
      '<dt>Utilisée dans</dt><dd>Projets : ' + (c.projets.join(', ') || '—') + ' · Architectures : ' + (c.architectures.join(', ') || '—') + ' · Spécialisations : ' + (specOf(c).join(', ') || '—') + '</dd>' +
      '<dt>Sources</dt><dd>' + c.sources.map(function (s) { return '<span class="chip" title="' + esc(R.sources[s] ? R.sources[s].titre : '') + '">' + s + '</span>'; }).join('') + '</dd></dl>';
  };

  V.graphe = function (arg) {
    var sel = arg && CID[arg] ? arg : 'TRT-02';
    return '<h1>Dépendances entre compétences</h1><p class="lead">Choisissez une compétence : la chaîne complète de ses prérequis (stricts et recommandés) et les compétences qu\'elle débloque sont mises en évidence.</p>' +
      '<div class="filters"><label>Compétence<select id="gsel">' + C.map(function (c) { return opt(c.id, c.id + ' ' + c.intitule, sel); }).join('') + '</select></label>' +
      '<label>Afficher<select id="gmode">' + opt('all', 'Prérequis stricts et recommandés', 'all') + opt('strict', 'Prérequis stricts seulement', '') + '</select></label></div>' + HL_LEG +
      '<div id="gout"></div><h2>Vue complète (schéma)</h2><p class="small">Vues filtrées disponibles dans l\'onglet Schémas (stricts, complémentarités).</p>';
  };
  V.graphe.after = function () {
    var s = document.getElementById('gsel'), m = document.getElementById('gmode');
    function draw() {
      var id = s.value, strict = m.value === 'strict';
      var anc = {}, q = [[id, 0]];
      while (q.length) { var x = q.shift(); var c = CID[x[0]]; var ps = c.prerequis_stricts.concat(strict ? [] : c.prerequis_recommandes);
        ps.forEach(function (p) { if (!(p in anc) || anc[p] < x[1] + 1) { anc[p] = x[1] + 1; q.push([p, x[1] + 1]); } }); }
      var desc = {}; q = [id];
      while (q.length) { var y = q.shift(); (NEXT[y] || []).forEach(function (n) { if ((!strict || n.type === 'strict') && !desc[n.id]) { desc[n.id] = 1; q.push(n.id); } }); }
      var lv = {}; Object.keys(anc).forEach(function (k) { (lv[anc[k]] = lv[anc[k]] || []).push(k); });
      var depths = Object.keys(lv).map(Number).sort(function (a, b) { return b - a; });
      var h = '<div class="grid" style="grid-template-columns:repeat(' + (depths.length + 2) + ',minmax(220px,1fr));overflow:auto">';
      depths.forEach(function (dp) { h += '<div><h3>Prérequis niveau −' + dp + '</h3>' + lv[dp].sort().map(function (i) { return compCard(CID[i]); }).join('') + '</div>'; });
      h += '<div><h3>Compétence choisie</h3>' + compCard(CID[id]) + '</div><div><h3>Débloque (' + Object.keys(desc).length + ')</h3>' + Object.keys(desc).sort().map(function (i) { return compCard(CID[i]); }).join('') + '</div></div>';
      var out = document.getElementById('gout'); out.innerHTML = h; bindHighlight(out);
      var self = out.querySelectorAll('.comp[data-id="' + id + '"]'); self.forEach(function (e) { e.classList.add('hl-self'); });
    }
    s.onchange = draw; m.onchange = draw; draw();
  };

  V.parcours = function () {
    var h = '<h1>Parcours d\'apprentissage et projets intégrateurs</h1><p class="lead">L\'ordre respecte les prérequis stricts (vérifié automatiquement).</p>';
    R.parcours.forEach(function (e) {
      h += '<details open><summary>' + e.id + ' — ' + esc(e.nom) + ' <span class="small">(' + e.competences.length + ' compétences)</span></summary><div class="inner"><p><strong>Objectif :</strong> ' + esc(e.objectif) + '</p>' +
        '<div class="grid">' + e.competences.map(function (i) { return compCard(CID[i]); }).join('') + '</div>' +
        '<p><strong>Activités :</strong> ' + esc(e.activites) + '<br><strong>Résultats attendus :</strong> ' + esc(e.resultats) + '<br><strong>Validation :</strong> ' + esc(e.validation) + '</p></div></details>';
    });
    h += '<h2>Projets intégrateurs</h2>';
    R.projets.forEach(function (p) {
      h += '<details><summary>' + p.id + ' — ' + esc(p.nom) + ' <span class="small">(difficulté ' + p.difficulte + '/4, étape ' + p.etape + ')</span></summary><div class="inner">' +
        '<p><strong>Contexte :</strong> ' + esc(p.contexte) + '</p><p><strong>Problème :</strong> ' + esc(p.probleme) + '</p><p><strong>Données :</strong> ' + esc(p.donnees) + '</p>' +
        '<p><strong>Objectifs :</strong> ' + esc(p.objectifs) + '</p><p><strong>Contraintes :</strong> ' + esc(p.contraintes) + '</p><p><strong>Résultats attendus :</strong> ' + esc(p.resultats) + '</p>' +
        '<p><strong>Prérequis :</strong> ' + esc(p.prerequis.join(', ')) + '</p><strong>Compétences mobilisées</strong><div class="grid">' + p.competences.map(function (i) { return compCard(CID[i]); }).join('') + '</div>' +
        '<strong>Critères de réussite</strong><ul>' + p.criteres.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></details>';
    });
    return h;
  };
  V.specialisations = function () {
    return '<h1>Spécialisations observées</h1><p class="lead">Elles partent du socle commun (étapes E0 à E3).</p>' + R.specialisations.map(function (s) {
      return '<details><summary>' + s.id + ' — ' + esc(s.nom) + '</summary><div class="inner"><p><strong>Observée dans :</strong> ' + esc(s.observee_dans) + '</p><p><strong>Missions :</strong> ' + esc(s.missions) + '</p><p><strong>Contextes :</strong> ' + esc(s.contextes) + '</p>' +
        '<strong>Socle mobilisé</strong><div class="grid">' + s.socle.map(function (i) { return compCard(CID[i]); }).join('') + '</div><strong>Spécifiques</strong><div class="grid">' + s.specifiques.map(function (i) { return compCard(CID[i]); }).join('') + '</div>' +
        '<strong>Avancées</strong><div class="grid">' + s.avancees.map(function (i) { return compCard(CID[i]); }).join('') + '</div><p><strong>Technologies fréquentes :</strong> ' + esc(s.technologies) + '</p><p><strong>Activités :</strong> ' + esc(s.activites) + '</p><p><strong>Évolutions :</strong> ' + esc(s.evolutions) + '</p></div></details>';
    }).join('');
  };
  V.architectures = function () {
    return '<h1>Architectures de référence</h1><p class="lead">Cinq architectures indépendantes d\'un fournisseur (sauf mention). Chaque composant renvoie aux compétences qu\'il mobilise.</p>' + R.architectures.map(function (a) {
      var file = SCHEMAS.filter(function (f) { return f.indexOf('Architectures/' + a.id + '_') === 0; })[0];
      return '<details><summary>' + a.id + ' — ' + esc(a.nom) + '</summary><div class="inner"><p class="small">Fournisseur : ' + esc(a.fournisseur) + '</p>' +
        (file ? '<p><a href="#schemas/' + encodeURIComponent(file) + '">Ouvrir le schéma avec zoom</a></p>' : '') +
        '<table><tr><th>Composant</th><th>Type</th><th>Compétences</th></tr>' + a.composants.map(function (c) { return '<tr><td>' + esc(c.nom) + '</td><td>' + esc(c.type) + '</td><td class="chips">' + c.competences.map(function (i) { return '<a href="#competence/' + i + '">' + i + '</a>'; }).join('') + '</td></tr>'; }).join('') + '</table>' +
        ['contexte', 'besoins', 'responsabilites', 'choix', 'avantages', 'limites', 'alternatives'].map(function (k) { return '<p><strong>' + { contexte: 'Contexte', besoins: 'Besoins', responsabilites: 'Responsabilités du Data Engineer', choix: 'Choix techniques', avantages: 'Avantages', limites: 'Limites', alternatives: 'Alternatives' }[k] + ' :</strong> ' + esc(a[k]) + '</p>'; }).join('') +
        '<p class="small">Sources : ' + a.sources.join(', ') + '</p></div></details>';
    }).join('');
  };
  V.technologies = function () {
    var top = {}; R.corpus.outils_top.forEach(function (t) { top[t[0]] = t[1]; });
    var TL = { ouvert: 'Open source / multi-environnements', editeur: 'Produit commercial', cloud: 'Service propre à un fournisseur cloud' };
    return '<h1>Cartographie des technologies</h1><p class="lead">Outils classés par fonction. Ce sont des exemples interchangeables : apprenez d\'abord la fonction, puis un outil représentatif.</p>' +
      '<div class="filters"><label>Type<select id="ttype">' + opt('', 'Tous', '') + Object.keys(TL).map(function (k) { return opt(k, TL[k], ''); }).join('') + '</select></label><label>Filtrer<input id="tq" placeholder="ex. Kafka"></label></div>' +
      '<div class="grid" id="tgrid">' + R.outils.map(function (f) {
        return '<div class="card"><strong>' + esc(f.fonction) + '</strong><ul class="notions">' + f.outils.map(function (t) {
          var n = top[t.nom] || top[t.nom.replace(/^(Apache|Amazon|AWS|Google|Azure) /, '')];
          return '<li data-type="' + t.type + '" data-name="' + esc(norm(t.nom)) + '">' + esc(t.nom) + ' <span class="small">— ' + esc(TL[t.type]) + ', ' + esc(t.ecosysteme) + (n ? ', ' + n + ' offres' : '') + '</span></li>';
        }).join('') + '</ul></div>';
      }).join('') + '</div><h2>Groupes d\'alternatives</h2><ul>' + R.alternatives.map(function (g) { return '<li><strong>' + esc(g.groupe) + '</strong> : ' + esc(g.outils.join(', ')) + '</li>'; }).join('') + '</ul>';
  };
  V.technologies.after = function () {
    var t = document.getElementById('ttype'), q = document.getElementById('tq');
    function ap() { var v = t.value, s = norm(q.value); document.querySelectorAll('#tgrid li').forEach(function (li) { li.hidden = (v && li.dataset.type !== v) || (s && li.dataset.name.indexOf(s) < 0); }); }
    t.onchange = ap; q.oninput = ap;
  };

  V.schemas = function (arg) {
    var cur = arg ? decodeURIComponent(arg) : SCHEMAS[0];
    return '<h1>Schémas</h1><p class="lead">Molette ou boutons pour zoomer, glisser pour se déplacer. Les fichiers SVG sont aussi dans <code>03_Roadmaps_Schemas/</code>.</p>' +
      '<div class="filters"><label>Schéma<select id="ssel">' + SCHEMAS.map(function (f) { return opt(f, f.replace('.svg', '').replace(/_/g, ' '), cur); }).join('') + '</select></label></div>' +
      '<div class="toolbar"><button id="zin" aria-label="Zoom avant">＋ Zoom</button><button id="zout" aria-label="Zoom arrière">－ Zoom</button><button id="zfit">Ajuster</button><a class="btn" id="sopen" target="_blank" rel="noopener">Ouvrir le fichier SVG</a></div>' +
      '<div class="viewer" id="viewer" tabindex="0" aria-label="Zone de visualisation, flèches pour se déplacer"><img id="simg" alt="Schéma"></div>';
  };
  V.schemas.after = function () {
    var vw = document.getElementById('viewer'), img = document.getElementById('simg'), sel = document.getElementById('ssel');
    var st = { s: 1, x: 0, y: 0 };
    function ap() { img.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + st.s + ')'; vw.dataset.scale = st.s.toFixed(3); }
    function fit() { var w = img.naturalWidth || 1500, h = img.naturalHeight || 1000; st.s = Math.min(vw.clientWidth / w, vw.clientHeight / h); st.x = (vw.clientWidth - w * st.s) / 2; st.y = 0; ap(); }
    function zoom(f, cx, cy) { cx = cx == null ? vw.clientWidth / 2 : cx; cy = cy == null ? vw.clientHeight / 2 : cy; var ns = Math.max(0.05, Math.min(8, st.s * f)); st.x = cx - (cx - st.x) * ns / st.s; st.y = cy - (cy - st.y) * ns / st.s; st.s = ns; ap(); }
    function load(f) { img.onload = fit; img.src = 'assets/schemas/' + f; document.getElementById('sopen').href = 'assets/schemas/' + f; img.alt = 'Schéma ' + f; }
    sel.onchange = function () { history.replaceState(null, '', '#schemas/' + encodeURIComponent(sel.value)); load(sel.value); };
    document.getElementById('zin').onclick = function () { zoom(1.25); };
    document.getElementById('zout').onclick = function () { zoom(0.8); };
    document.getElementById('zfit').onclick = fit;
    vw.addEventListener('wheel', function (e) { e.preventDefault(); var r = vw.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 0.87, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    var drag = null;
    vw.addEventListener('pointerdown', function (e) { drag = { x: e.clientX - st.x, y: e.clientY - st.y }; vw.setPointerCapture(e.pointerId); vw.style.cursor = 'grabbing'; });
    vw.addEventListener('pointermove', function (e) { if (drag) { st.x = e.clientX - drag.x; st.y = e.clientY - drag.y; ap(); } });
    vw.addEventListener('pointerup', function () { drag = null; vw.style.cursor = 'grab'; });
    vw.addEventListener('keydown', function (e) { var k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { st.x += k[0]; st.y += k[1]; ap(); e.preventDefault(); } if (e.key === '+') zoom(1.25); if (e.key === '-') zoom(0.8); });
    load(sel.value);
  };

  // ---------- autoévaluation
  function loadAE() { try { return JSON.parse(localStorage.getItem(STORE)) || { profil: 'Junior', niveaux: {} }; } catch (e) { return { profil: 'Junior', niveaux: {} }; } }
  function saveAE(a) { try { localStorage.setItem(STORE, JSON.stringify(a)); return true; } catch (e) { return false; } }
  V.autoevaluation = function () {
    var a = loadAE();
    var h = '<h1>Autoévaluation</h1><p class="lead">Indiquez votre niveau actuel (0 à 4) pour chaque compétence et choisissez un profil cible. Les réponses sont enregistrées automatiquement dans ce navigateur (stockage local), sans envoi sur Internet.</p>' +
      '<div class="filters"><label>Profil cible<select id="aeProf">' + PROFILS.map(function (p) { return opt(p, p, a.profil); }).join('') + '</select></label>' +
      '<label>Domaine affiché<select id="aeDom">' + opt('', 'Tous', '') + R.domaines.map(function (d) { return opt(d.id, d.id + ' ' + d.nom, ''); }).join('') + '</select></label>' +
      '<button type="button" id="aeSave" class="primary">Enregistrer</button><button type="button" id="aeReset">Réinitialiser</button><button type="button" id="aeExport">Exporter (JSON)</button><span class="small" id="aeMsg" role="status"></span></div>' +
      '<div class="card" id="aeSummary"></div><h2>Mes niveaux</h2><div id="aeList">';
    R.domaines.forEach(function (d) {
      h += '<section class="aeDom" data-dom="' + d.id + '"><h3 style="border-left:6px solid ' + d.couleur + ';padding-left:8px">' + d.id + ' — ' + esc(d.nom) + '</h3>';
      C.filter(function (c) { return c.domaine === d.id; }).forEach(function (c) {
        var v = a.niveaux[c.id] || 0;
        h += '<div class="auto-row"><label for="ae-' + c.id + '"><a href="#competence/' + c.id + '">' + c.id + '</a> ' + esc(c.intitule) + '</label>' +
          '<select id="ae-' + c.id + '" data-id="' + c.id + '" aria-label="Mon niveau pour ' + esc(c.intitule) + '">' + [0, 1, 2, 3, 4].map(function (n) { return opt(String(n), String(n), String(v)); }).join('') + '</select>' +
          '<span class="tgt small" data-tgt="' + c.id + '"></span></div>';
      });
      h += '</section>';
    });
    return h + '</div><h2>Échelle</h2><table>' + R.niveaux_maitrise.map(function (n) { return '<tr><td><span class="lvl l' + n.niveau + '">' + n.niveau + '</span> ' + esc(n.nom) + '</td><td>' + esc(n.criteres.join(' ; ')) + '</td></tr>'; }).join('') + '</table>';
  };
  V.autoevaluation.after = function () {
    var a = loadAE();
    var prof = document.getElementById('aeProf'), msg = document.getElementById('aeMsg');
    function collect() { a.profil = prof.value; document.querySelectorAll('#aeList select').forEach(function (s) { a.niveaux[s.dataset.id] = +s.value; }); }
    function summary() {
      var p = prof.value, tot = 0, got = 0, gaps = [], perDom = {};
      C.forEach(function (c) {
        var t = c.niveaux[p], v = a.niveaux[c.id] || 0;
        var el = document.querySelector('[data-tgt="' + c.id + '"]');
        if (el) el.innerHTML = 'Cible ' + p + ' : <span class="lvl l' + t + '">' + t + '</span> ' + (t === 0 ? '' : (v >= t ? '<span class="ok">✓ atteint</span>' : '<span class="gap">écart ' + (t - v) + '</span>'));
        if (t > 0) { tot += t; got += Math.min(v, t); var pd = perDom[c.domaine] = perDom[c.domaine] || [0, 0]; pd[0] += t; pd[1] += Math.min(v, t); if (v < t) gaps.push({ c: c, g: t - v }); }
      });
      gaps.sort(function (x, y) { return y.g - x.g || (x.c.etape_parcours < y.c.etape_parcours ? -1 : 1); });
      var pct = tot ? Math.round(100 * got / tot) : 0;
      document.getElementById('aeSummary').innerHTML = '<strong>Progression vers le profil ' + esc(p) + ' : <span id="aePct">' + pct + '</span> %</strong> <span class="small">(somme des niveaux atteints plafonnés à la cible / somme des niveaux cibles)</span>' +
        '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
        '<table style="margin-top:10px"><tr><th>Domaine</th><th>Progression</th></tr>' + R.domaines.map(function (d) { var pd = perDom[d.id] || [0, 0]; var x = pd[0] ? Math.round(100 * pd[1] / pd[0]) : 100; return '<tr><td>' + d.id + ' ' + esc(d.nom) + '</td><td><div class="bar"><i style="width:' + x + '%"></i></div>' + x + ' %</td></tr>'; }).join('') + '</table>' +
        '<h3>Écarts prioritaires (' + gaps.length + ')</h3>' + (gaps.length ? '<ol id="aeGaps">' + gaps.slice(0, 15).map(function (g) { return '<li><a href="#competence/' + g.c.id + '">' + g.c.id + ' ' + esc(g.c.intitule) + '</a> — écart de ' + g.g + ' niveau(x) (étape ' + g.c.etape_parcours + ')</li>'; }).join('') + '</ol>' + (gaps.length > 15 ? '<p class="small">… et ' + (gaps.length - 15) + ' autres.</p>' : '') : '<p class="ok" id="aeGaps">Aucun écart : profil cible atteint.</p>');
    }
    document.querySelectorAll('#aeList select').forEach(function (s) { s.addEventListener('change', function () { collect(); saveAE(a); summary(); msg.textContent = 'Enregistré automatiquement.'; }); });
    prof.onchange = function () { collect(); saveAE(a); summary(); };
    document.getElementById('aeDom').onchange = function (e) { document.querySelectorAll('.aeDom').forEach(function (s) { s.hidden = e.target.value && s.dataset.dom !== e.target.value; }); };
    document.getElementById('aeSave').onclick = function () { collect(); msg.textContent = saveAE(a) ? 'Autoévaluation enregistrée dans ce navigateur.' : 'Échec de l\'enregistrement (stockage local indisponible).'; };
    document.getElementById('aeReset').onclick = function () { a = { profil: prof.value, niveaux: {} }; localStorage.removeItem(STORE); document.querySelectorAll('#aeList select').forEach(function (s) { s.value = '0'; }); summary(); msg.textContent = 'Autoévaluation réinitialisée.'; };
    document.getElementById('aeExport').onclick = function () { collect(); var b = new Blob([JSON.stringify(a, null, 1)], { type: 'application/json' }); var u = URL.createObjectURL(b); var l = document.createElement('a'); l.href = u; l.download = 'autoevaluation_data_engineer.json'; document.body.appendChild(l); l.click(); l.remove(); };
    summary();
  };

  V.sources = function () {
    var cp = R.corpus;
    function t(obj, title) { return '<table><tr><th>' + title + '</th><th>Offres</th><th>%</th></tr>' + Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a]; }).map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + obj[k] + '</td><td>' + fr((100 * obj[k] / cp.N_offres).toFixed(1)) + ' %</td></tr>'; }).join('') + '</table>'; }
    return '<h1>Sources et méthodologie</h1>' +
      '<h2>Méthode</h2><ol><li>Collecte de ' + cp.N_offres + ' offres réelles (≈125 pages ouvertes) par recherche web et lecture page par page, extraction structurée.</li><li>Détection de 42 concepts par offre (présence/absence) ; dénominateur des pourcentages : N = ' + cp.N_offres + '.</li><li>Lecture de 18 sources : référentiels (SFIA, Skills England, O*NET, Apec), certifications (AWS, Google Cloud, Databricks, Microsoft), enquêtes, ouvrages et retours d\'expérience.</li><li>Triangulation et niveau de preuve calculé : 2 points si ≥ 50 % des offres, 1 point entre 25 et 50 %, +1 par type de source qui confirme ; Fort ≥ 4, Modéré 2–3, Limité ≤ 1.</li><li>Contrôles automatiques : unicité, références, absence de cycles, cohérence du parcours.</li></ol>' +
      '<p class="warn">Limites principales : échantillon de ' + cp.N_offres + ' offres (objectif 100 non atteint, limite de lecture web), non représentatif statistiquement ; sur-représentation de certains sites carrière ; recherches surtout en anglais ; détection automatique imparfaite. Détails dans <code>07_Validation/Limites_Etude.md</code>.</p>' +
      '<h2>Échantillon</h2><div class="cols"><div>' + t(cp.niveaux, 'Niveau') + '</div><div>' + t(cp.regions, 'Région') + '</div></div><div class="cols" style="margin-top:12px"><div>' + t(cp.environnements, 'Environnement') + '</div><div>' + t(cp.types_sources, 'Type de diffusion') + '</div></div>' +
      '<h2>Registre des sources</h2><table><tr><th>ID</th><th>Type</th><th>Titre</th><th>Date</th><th>Apport</th></tr>' + Object.keys(R.sources).map(function (k) { var s = R.sources[k]; return '<tr><td>' + k + '</td><td>' + esc(s.type) + '</td><td>' + (/^https?:/.test(s.url) ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.titre) + '</a>' : esc(s.titre)) + '</td><td>' + esc(s.date) + '</td><td>' + esc(s.apport) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="small">Les liens externes nécessitent une connexion Internet ; le reste de l\'application fonctionne hors ligne.</p>';
  };

  // ---------- routeur
  function route() {
    var h = (location.hash || '#accueil').slice(1).split('/');
    var name = h[0] || 'accueil', arg = h.slice(1).join('/');
    if (!V[name]) name = 'accueil';
    try {
      main.innerHTML = V[name](arg);
      if (V[name].after) V[name].after(arg);
    } catch (e) { main.innerHTML = '<p class="warn">Erreur d\'affichage : ' + esc(e.message) + '</p>'; if (window.console) console.error(e); }
    document.querySelectorAll('.nav a').forEach(function (a) { a.classList.toggle('active', a.dataset.route === (name === 'competence' ? 'domaines' : name)); });
    document.title = (name === 'competence' && CID[arg] ? arg + ' — ' : '') + 'Roadmap Data Engineer';
    document.getElementById('nav').classList.remove('open');
    if (!/^#(schemas|graphe)/.test(location.hash)) window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', route);

  // recherche globale
  var q = document.getElementById('q'), sr = document.getElementById('searchResults');
  q.addEventListener('input', function () {
    var s = norm(q.value.trim());
    if (s.length < 2) { sr.hidden = true; sr.innerHTML = ''; return; }
    var terms = s.split(/\s+/);
    var res = C.filter(function (c) { return terms.every(function (t) { return c._txt.indexOf(t) >= 0; }); });
    sr.innerHTML = res.length ? res.slice(0, 30).map(function (c) { return '<a role="option" href="#competence/' + c.id + '"><strong>' + c.id + '</strong> ' + esc(c.intitule) + ' <span class="small">— ' + esc(c.domaine_nom) + '</span></a>'; }).join('') : '<div style="padding:8px 12px" class="small">Aucun résultat.</div>';
    sr.hidden = false;
  });
  q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { sr.hidden = true; } if (e.key === 'ArrowDown') { var f = sr.querySelector('a'); if (f) { f.focus(); e.preventDefault(); } } });
  sr.addEventListener('click', function () { sr.hidden = true; q.value = ''; });
  document.addEventListener('click', function (e) { if (!e.target.closest('.search')) sr.hidden = true; });
  var mb = document.getElementById('menuBtn');
  mb.addEventListener('click', function () { var n = document.getElementById('nav'); n.classList.toggle('open'); mb.setAttribute('aria-expanded', n.classList.contains('open')); });
  document.getElementById('foot').textContent = R.meta.titre + ' — version ' + R.meta.version + ' (' + R.meta.date_mise_a_jour + '). Données : ' + R.corpus.N_offres + ' offres et 18 sources. Application hors ligne, sans dépendance externe.';
  route();
})();
