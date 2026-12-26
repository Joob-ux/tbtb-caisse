/* Somme facultative pour certains clients (réglage sommeFacultative dans client.js) */
const SOMME_FACULTATIVE = !!(window.CLIENT && window.CLIENT.sommeFacultative);
/* colisLignes (réglage du client) : plusieurs lignes de colis (nature + nombre) avec un bouton « Ajouter un colis » */
const COLIS_LIGNES = !!(window.CLIENT && window.CLIENT.colisLignes);
/* destinationFixe (réglage du client) : une seule destination, choisie d'office et grisée */
const DEST_FIXE = (window.CLIENT && window.CLIENT.destinationFixe) || '';
function poserDestFixe() {
  if (!DEST_FIXE) return;
  const sel = document.getElementById('f-dest-sel'), f = document.getElementById('f-dest');
  sel.value = DEST_FIXE; f.value = DEST_FIXE; f.hidden = true; sel.disabled = true;
}
if (SOMME_FACULTATIVE) { const q = document.querySelector('label.amount .req'); if (q) q.remove(); }
/* Caisse — logique de l'application
   Mode téléphone : le reçu est généré en PDF (partage / téléchargement).
   Mode TPE : l'appli Android expose window.Android.printReceipt → RawBT imprime le ticket. */
const $ = id => document.getElementById(id);
const { fmt, showDate, lettres, ticketPDF } = window.TBTB;
const CLIENT = window.CLIENT;
const KEY = 'tbtb_recus_v1';   // clés de stockage gardées telles quelles : chaque client a sa propre adresse, donc son propre stockage
const pad = n => String(n).padStart(2, '0');
const toLocalInput = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* Téléphone sénégalais : 9 chiffres, +221 facultatif → « 77 123 45 67 » */
/* telMali (réglage du client) : numéros maliens (8 chiffres, +223 facultatif → « 79 95 31 28 »)
   et sénégalais (9 chiffres, +221 facultatif → « 77 123 45 67 ») acceptés tous les deux */
const TEL_MALI = !!(window.CLIENT && window.CLIENT.telMali);
const telDigits = s => { let d = String(s).replace(/\D/g, '');
  if (TEL_MALI) { if (d.startsWith('223') && d.length > 9) d = d.slice(3); else if (d.startsWith('221') && d.length > 9) d = d.slice(3); return d.slice(0, 9); }
  if (d.startsWith('221') && d.length > 9) d = d.slice(3); return d.slice(0, 9); };
const telFmt = s => { const d = telDigits(s);
  if (TEL_MALI && d.length < 9) return (d.match(/.{1,2}/g) || []).join(' ');
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' '); };

/* Interface aux couleurs du client (titre, logo, destinations, suivi) */
(function appliquerClient() {
  const E = CLIENT.entreprise;
  document.title = 'Caisse ' + E.sigle;
  $('c-nom').textContent = E.nom;
  $('c-logo').alt = 'Logo ' + E.nom;
  const sel = $('f-dest-sel'), autre = sel.querySelector('option[value="*"]');
  (CLIENT.destinations || []).forEach(v => { const o = document.createElement('option'); o.textContent = v; sel.insertBefore(o, autre); });
  poserDestFixe();
  if (!CLIENT.suiviUrl) $('sync').hidden = true;
  if (CLIENT.couleur) {
    document.querySelector('meta[name="theme-color"]').content = CLIENT.couleur;
    const st = document.createElement('style');   // couleur en mode clair ; le mode sombre garde ses couleurs
    st.textContent = `@media not (prefers-color-scheme:dark){:root:not([data-theme="dark"]){--brand:${CLIENT.couleur}}}:root[data-theme="light"]{--brand:${CLIENT.couleur}}`;
    document.head.appendChild(st);
  }
})();

/* Détection du pont Android (RawBT via WebView) */
const ANDROID_PRINT = !!(window.Android && typeof window.Android.printReceipt === 'function');

$('mode').textContent = ANDROID_PRINT ? 'Impression TPE (RawBT)' : 'Reçus en PDF';
const LIB_VALIDER = ANDROID_PRINT ? 'Valider et imprimer' : 'Valider et créer le PDF';
const LIB_MODIF = ANDROID_PRINT ? 'Enregistrer la modification et imprimer' : 'Enregistrer la modification';
$('btn-submit').textContent = LIB_VALIDER;
/* Colis : uniquement des chiffres (nombre de colis) */
const colisChiffres = s => String(s || '').replace(/\D/g, '').slice(0, 6);

/* Lignes de colis (clients avec colisLignes) : le reçu garde colis = total en texte (« 5 (2 Valise, 3 Carton) »),
   lu tel quel par l'historique, les totaux et le suivi, et colisListe = [{ nb, nature }] pour le ticket. */
function colisLigneHTML(l) {
  return `<div class="cl-ligne"><input class="cl-nature" type="text" autocomplete="off" maxlength="24" placeholder="Nature" value="${esc((l && l.nature) || '')}">`
    + `<input class="cl-nb" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="Nb" value="${esc((l && l.nb) || '')}">`
    + `<input class="cl-prix" type="text" inputmode="numeric" autocomplete="off" placeholder="Somme F" value="${l && l.somme ? fmt(l.somme) : ''}">`
    + `<button type="button" class="mini cl-suppr" aria-label="Retirer ce colis">✕</button></div>`;
}
function colisPoser(liste) {
  if (!COLIS_LIGNES) return;
  $('cl-lignes').innerHTML = (liste && liste.length ? liste : [null]).map(colisLigneHTML).join('');
}
function colisLire() {
  const liste = [...document.querySelectorAll('#cl-lignes .cl-ligne')].map(d => {
    const nature = d.querySelector('.cl-nature').value.trim(), n = parseInt(colisChiffres(d.querySelector('.cl-nb').value)) || 0;
    const somme = parseInt(d.querySelector('.cl-prix').value.replace(/\D/g, '')) || 0;
    const l = { nb: n || (nature || somme ? 1 : 0), nature };
    if (somme) l.somme = somme;   // somme de la ligne (facultative) : la somme du reçu devient le total des lignes
    return l;
  }).filter(l => l.nb);
  const total = liste.reduce((s, l) => s + l.nb, 0);
  const detail = liste.some(l => l.nature) ? ' (' + liste.map(l => l.nb + ' ' + (l.nature || 'colis')).join(', ') + ')' : '';
  return { liste, colis: total ? String(total) + detail : '', somme: liste.reduce((s, l) => s + (l.somme || 0), 0) };
}
if (TEL_MALI) $('f-tel').placeholder = '79 12 34 56 ou 77 123 45 67';
if (COLIS_LIGNES) {
  const lab = $('f-colis').closest('label'); lab.hidden = true;
  const box = document.createElement('div'); box.className = 'cl-box';
  box.innerHTML = '<b class="lbl cl-titre">Colis <i class="req">*</i></b><div id="cl-lignes"></div>'
    + '<div class="cl-pied"><button type="button" class="mini" id="cl-ajout">+ Ajouter un colis</button><span id="cl-total"></span></div>';
  lab.parentNode.parentNode.insertBefore(box, lab.parentNode);
  colisPoser();
  box.addEventListener('input', e => {
    if (e.target.classList.contains('cl-nb')) { const v = colisChiffres(e.target.value).slice(0, 4); if (e.target.value !== v) e.target.value = v; }
    if (e.target.classList.contains('cl-prix')) { const n = e.target.value.replace(/\D/g, '').slice(0, 9); e.target.value = n ? fmt(n) : ''; }
    render();
  });
  box.addEventListener('click', e => {
    if (e.target.id === 'cl-ajout') { $('cl-lignes').insertAdjacentHTML('beforeend', colisLigneHTML()); const ls = $('cl-lignes').querySelectorAll('.cl-nature'); ls[ls.length - 1].focus(); render(); }
    else if (e.target.classList.contains('cl-suppr')) {
      const d = e.target.closest('.cl-ligne');
      if ($('cl-lignes').children.length > 1) d.remove(); else d.querySelectorAll('input').forEach(i => { i.value = ''; });
      render();
    }
  });
}

/* Stockage local (sur l'appareil) */
function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) return v; } catch (e) {} return []; }
let recus = load();
/* Le plus grand numéro déjà utilisé est gardé à part : après une suppression, la numérotation continue (jamais deux reçus avec le même numéro) */
const K_MAX = 'tbtb_dernier_num';
const maxNum = () => recus.reduce((m, r) => Math.max(m, parseInt(String(r.num).split('-')[1]) || 0), 0);
const maxGarde = () => { try { return parseInt(localStorage.getItem(K_MAX)) || 0; } catch (e) { return 0; } };
function save() { try { localStorage.setItem(KEY, JSON.stringify(recus)); localStorage.setItem(K_MAX, String(Math.max(maxGarde(), maxNum()))); } catch (e) {} }
function nextNum() { return CLIENT.prefixe + '-' + String(Math.max(maxNum(), maxGarde()) + 1).padStart(6, '0'); }

/* Aperçu écran */
const truck = `<svg viewBox="0 0 64 36" aria-hidden="true"><rect x="1" y="4" width="38" height="22" fill="#111"/><path d="M41 10h12l9 9v7H41z" fill="#111"/><rect x="45" y="13" width="7" height="6" fill="#fff"/><circle cx="12" cy="29" r="5" fill="#111" stroke="#fff" stroke-width="2"/><circle cx="51" cy="29" r="5" fill="#111" stroke="#fff" stroke-width="2"/></svg>`;
/* Lignes de l'en-tête sous le nom du gérant. telEnBas (réglage du client) : les téléphones passent en dernier. */
const enteteLignes = E => E.telEnBas ? [E.lignes, E.info, E.adresse, E.tel] : [E.tel, E.lignes, E.info, E.adresse];
/* Détail des colis à imprimer ligne par ligne (seulement si une nature est donnée) */
const colisDetail = r => (Array.isArray(r.colisListe) && r.colisListe.some(l => l.nature || l.somme)) ? r.colisListe : null;
/* Une ligne de colis sur le ticket : « Valise x2 » + somme si la ligne en a une, sinon « Valise » + nombre */
const colisLigneTicket = l => l.somme ? [String(l.nature || 'Colis').slice(0, 16) + ' x' + l.nb, fmt(l.somme) + ' F'] : [String(l.nature || 'Colis').slice(0, 18), String(l.nb)];
/* Ligne facultative : rien n'est affiché quand la valeur est vide */
const opt = (label, v) => v ? `<div class="t-line"><span>${label}</span><b>${esc(v)}</b></div>` : '';
function ticketHTML(r) {
  const E = window.TBTB.ENTREPRISE, s = Number(r.somme) || 0;
  return `<div class="t-c"><div class="t-logo">${window.TBTB_LOGO ? `<img class="t-img" src="${window.TBTB_LOGO}" alt="">` : truck}</div><div class="t-name">${E.sigle}</div>
    <div class="t-sub">${E.nom}</div><div class="t-djily">${E.gerant}</div>
    ${enteteLignes(E).map(v => `<div class="t-sub">${v}</div>`).join('')}</div>
  <hr class="t-hr"><div class="t-c t-title">Reçu de transport</div>
  <div class="t-line"><span>N°</span><b>${esc(r.num)}</b></div>
  ${opt('Date', showDate(r.date))}<hr class="t-hr">
  <div class="t-line"><span>Nom</span><b>${esc(r.nom || '—')}</b></div>
  ${opt('Destination', r.dest)}${opt('Tél. dest.', r.tel)}
  ${colisDetail(r) ? colisDetail(r).map(l => { const [a, b] = colisLigneTicket(l); return `<div class="t-line"><span>${esc(a)}</span><b>${esc(b)}</b></div>`; }).join('') + `<div class="t-line t-colis"><span>Total colis</span><b>${colisDetail(r).reduce((s, l) => s + l.nb, 0)}</b></div>`
    : `<div class="t-line t-colis"><span>Colis</span><b>${esc(r.colis || '—')}</b></div>`}
  ${s ? `<hr class="t-hr"><div class="t-line t-total"><span>Somme</span><b>${fmt(s)} F CFA</b></div>
  <div class="t-words">Arrêté à la somme de ${lettres(s)} francs CFA.</div>` : ''}
  <div class="t-c t-foot"><b>${E.slogan}</b><br>Merci de votre confiance.<br>Conservez ce reçu pour retirer vos colis.</div>`;
}
function current() {
  const r = { num: $('f-num').value, date: $('f-date').value, nom: $('f-nom').value.trim(), dest: $('f-dest').value.trim(), tel: telFmt($('f-tel').value), colis: colisChiffres($('f-colis').value),
    somme: parseInt($('f-somme').value.replace(/\D/g, '')) || 0 };
  if (COLIS_LIGNES) { const c = colisLire(); r.colis = c.colis; r.colisListe = c.liste; if (c.somme) r.somme = c.somme; }
  return r;
}
function render() {
  const r = current(); $('ticket').innerHTML = ticketHTML(r);
  if (COLIS_LIGNES) {
    const n = parseInt(r.colis) || 0, c = colisLire();
    $('cl-total').textContent = n ? `Total : ${n} colis` + (c.somme ? ` · ${fmt(c.somme)} F` : '') : '';
    /* Sommes par ligne : la somme du reçu est leur total (non modifiable à la main tant qu'une ligne a une somme) */
    const fs = $('f-somme'); fs.readOnly = !!c.somme;
    if (c.somme) { fs.value = fmt(c.somme); fs.dataset.auto = '1'; }
    else if (fs.dataset.auto) { fs.value = ''; delete fs.dataset.auto; }
  }
  $('f-words').textContent = r.somme ? lettres(r.somme) + ' francs CFA' : '';
}

/* === TEXTE BRUT POUR L'IMPRIMANTE THERMIQUE (32 colonnes) === */
function ticketText(r) {
  const E = window.TBTB.ENTREPRISE, s = Number(r.somme) || 0;
  const L = '--------------------------------';
  const line = (label, value) => {
    const left = String(label);
    const right = String(value || '—');
    const spaces = Math.max(1, 32 - left.length - right.length);
    return left + ' '.repeat(spaces) + right + '\n';
  };
  let t = '';
  t += '        ' + E.sigle + '\n';
  t += E.nom + '\n';
  t += E.gerant + '\n';
  enteteLignes(E).forEach(v => { t += v + '\n'; });
  t += L + '\n';
  t += '     Reçu de transport\n';
  t += L + '\n';
  t += line('N°', r.num);
  const optLine = (label, v) => v ? line(label, v) : '';
  t += optLine('Date', showDate(r.date));
  t += L + '\n';
  t += line('Nom', r.nom);
  t += optLine('Destination', r.dest);
  t += optLine('Tél. dest.', r.tel);
  if (colisDetail(r)) { colisDetail(r).forEach(l => { const [a, b] = colisLigneTicket(l); t += line(a, b); }); t += line('TOTAL COLIS', colisDetail(r).reduce((s, l) => s + l.nb, 0)); }
  else t += 'COLIS : ' + String(r.colis || '—').toUpperCase() + '\n';
  if (s) { t += L + '\n' + line('Somme', fmt(s) + ' F CFA') + '\nArrêté à la somme de ' + lettres(s) + ' francs CFA.\n'; }
  t += L + '\n';
  t += '   ' + E.slogan + '\n';
  t += 'Merci de votre confiance.\n';
  t += 'Conservez ce reçu pour retirer vos colis.\n\n\n';
  return t;
}

/* Sortie : RawBT (TPE) ou PDF (téléphone) */
const payload = r => JSON.stringify(Object.assign({}, r, { entreprise: window.TBTB.ENTREPRISE, dateTxt: showDate(r.date), sommeTxt: fmt(r.somme), lettres: lettres(r.somme) }));
let lastUrl = null, lastFile = null;
function makePDF(r) {
  const doc = ticketPDF(window.jspdf.jsPDF, r);
  const blob = doc.output('blob');
  const name = `Recu-${r.num}.pdf`;
  if (lastUrl) URL.revokeObjectURL(lastUrl);
  lastUrl = URL.createObjectURL(blob);
  lastFile = new File([blob], name, { type: 'application/pdf' });
  $('btn-dl').href = lastUrl; $('btn-dl').download = name;
  const canShare = navigator.canShare && navigator.canShare({ files: [lastFile] });
  $('btn-share').hidden = !canShare;
}

/* Impression via RawBT (pont Android).
   - Android.printRaw (appli récente) : ticket en image ESC/POS, comme l'aperçu, avec logo.
   - Android.printReceipt seul (ancienne appli) : TEXTE uniquement. Ce pont encode l'URL et RawBT
     imprimerait alors le base64 comme du texte (ticket sans fin) : ne jamais lui passer d'image. */
async function printViaRawBT(r) {
  if (typeof window.Android.printRaw === 'function') {
    let img = null;
    try { img = await window.TBTB.ticketEscPos(r); } catch (e) {}
    if (img) { window.Android.printRaw('base64,' + img); return; }
  }
  window.Android.printReceipt(ticketText(r));
}

function output(r) {
  if (ANDROID_PRINT) {
    printViaRawBT(r).catch(e => { const m = $('msg'); m.className = 'msg err'; m.textContent = `Reçu ${r.num} enregistré, mais l'impression a échoué : ${e}`; m.hidden = false; });
    return `Reçu ${r.num} envoyé à l'imprimante.`;
  }
  lastRecu = r; makePDF(r); return `Reçu ${r.num} prêt : imprimez-le ou partagez le PDF.`;
}

function printTicket(r) {
  if (ANDROID_PRINT) {
    printViaRawBT(r);
    return;
  }
  $('print-area').innerHTML = '<div class="ticket">' + ticketHTML(r) + '</div>';
  setTimeout(() => window.print(), 50);
}

let lastRecu = null;
$('btn-print').onclick = () => { if (lastRecu) printTicket(lastRecu); };
$('btn-share').onclick = async () => {
  if (!lastFile) return;
  try { await navigator.share({ files: [lastFile], title: lastFile.name }); } catch (e) {}
};

/* Formulaire */
function resetForm() {
  $('f-num').value = nextNum(); $('f-date').value = toLocalInput(new Date());
  $('f-nom').value = ''; $('f-dest').value = ''; $('f-dest-sel').value = ''; $('f-dest').hidden = true; $('f-tel').value = ''; $('f-colis').value = ''; $('f-somme').value = ''; colisPoser(); poserDestFixe();
  $('msg').hidden = true; $('done').hidden = true; finEdition(); dernierValide = null; $('btn-edit').hidden = true; render(); $('f-nom').focus();
}
/* Modification d'un reçu déjà enregistré (erreur de saisie) : même numéro, même place dans l'historique */
let editNum = null, dernierValide = null;
function finEdition() { editNum = null; $('edit-bar').hidden = true; $('btn-submit').textContent = LIB_VALIDER; }
function modifier(r) {
  if (!r) return;
  tab('new');
  editNum = r.num;
  $('f-num').value = r.num; $('f-date').value = r.date || '';
  $('f-nom').value = r.nom || ''; $('f-tel').value = r.tel || '';
  const opt = [...$('f-dest-sel').options].find(o => o.value && o.value !== '*' && destKey(o.value) === destKey(r.dest));
  if (opt) { $('f-dest-sel').value = opt.value; $('f-dest').value = opt.value; $('f-dest').hidden = true; }
  else { $('f-dest-sel').value = r.dest ? '*' : ''; $('f-dest').value = r.dest || ''; $('f-dest').hidden = !r.dest; }
  $('f-colis').value = colisChiffres(r.colis); $('f-somme').value = r.somme ? fmt(r.somme) : '';
  colisPoser(Array.isArray(r.colisListe) && r.colisListe.length ? r.colisListe : [{ nb: parseInt(r.colis) || '', nature: '' }]);
  $('edit-text').textContent = `Modification du reçu ${r.num}`; $('edit-bar').hidden = false;
  $('btn-submit').textContent = LIB_MODIF; $('btn-edit').hidden = true;
  $('msg').hidden = true; $('done').hidden = true; render();
  window.scrollTo(0, 0); $('f-nom').focus();
}
$('edit-cancel').onclick = resetForm;
$('btn-edit').onclick = () => modifier(recus.find(x => x.num === dernierValide));
['f-date', 'f-nom', 'f-dest'].forEach(id => $(id).addEventListener('input', render));
$('f-tel').addEventListener('input', e => { e.target.value = telFmt(e.target.value); render(); });
$('f-colis').addEventListener('input', e => { const v = colisChiffres(e.target.value); if (e.target.value !== v) e.target.value = v; render(); });
$('f-somme').addEventListener('input', e => { const n = e.target.value.replace(/\D/g, ''); e.target.value = n ? fmt(n) : ''; render(); });
$('reset').onclick = resetForm;
/* Nom du client : dès les premières lettres, les clients déjà enregistrés sont proposés
   (début du nom ou d'un des mots : « ndi » trouve « Moussa Ndiaye »). Les plus récents d'abord. */
function clientsConnus() {
  const m = new Map(); recus.forEach(r => { const k = normNom(r.nom); if (k && !m.has(k)) m.set(k, r.nom.trim()); });
  return [...m.entries()];
}
function suggNom() {
  const box = $('nom-sugg'), key = normNom($('f-nom').value);
  if (!key) { box.hidden = true; return; }
  const debut = [], mot = [];
  clientsConnus().forEach(([k, n]) => {
    if (k === key) return;
    if (k.startsWith(key)) debut.push(n); else if (k.split(' ').some(w => w.startsWith(key))) mot.push(n);
  });
  const list = debut.concat(mot).slice(0, 6);
  box.innerHTML = list.map(n => `<button type="button" role="option" tabindex="-1">${esc(n)}</button>`).join('');
  box.hidden = !list.length;
}
$('f-nom').addEventListener('input', suggNom);
$('f-nom').addEventListener('focus', suggNom);
$('f-nom').addEventListener('blur', () => setTimeout(() => { $('nom-sugg').hidden = true; }, 150));
$('f-nom').addEventListener('keydown', e => { if (e.key === 'Escape') $('nom-sugg').hidden = true; });
/* mousedown (avant la perte du focus) pour que le choix soit pris au toucher comme à la souris */
$('nom-sugg').addEventListener('mousedown', e => {
  const b = e.target.closest('button'); if (!b) return;
  e.preventDefault(); $('f-nom').value = b.textContent; $('nom-sugg').hidden = true; render();
  ($('f-dest-sel').value ? (COLIS_LIGNES ? document.querySelector('#cl-lignes .cl-nature') : $('f-colis')) : $('f-dest-sel')).focus();
});
/* Destination : choix dans la liste, ou « Autre » pour l'écrire */
$('f-dest-sel').addEventListener('change', e => {
  const v = e.target.value, autre = v === '*';
  $('f-dest').hidden = !autre; $('f-dest').value = autre ? '' : v;
  if (autre) $('f-dest').focus();
  render();
});
$('form').addEventListener('submit', e => {
  e.preventDefault(); const r = current(), m = $('msg');
  /* Obligatoires : nom, destination, colis et somme (sauf si client.js met sommeFacultative: true) ; le reste est facultatif. Une date vide prend l'heure actuelle */
  const missing = []; if (!r.nom) missing.push('le nom'); if (!r.dest) missing.push('la destination'); if (!r.colis) missing.push('le colis'); if (!r.somme && !SOMME_FACULTATIVE) missing.push('la somme');
  if (missing.length) { m.className = 'msg err'; m.textContent = 'Renseignez ' + missing.join(', ').replace(/, ([^,]*)$/, ' et $1') + ' avant de valider.'; m.hidden = false; return; }
  if (!r.date) { r.date = toLocalInput(new Date()); $('f-date').value = r.date; }
  if (editNum) {
    const i = recus.findIndex(x => x.num === editNum);
    if (i < 0) { m.className = 'msg err'; m.textContent = 'Ce reçu n\'existe plus dans l\'historique.'; m.hidden = false; return; }
    r.num = editNum; r.modifie = toLocalInput(new Date());
    recus[i] = Object.assign({}, recus[i], r); save(); renderHist();
    if (window.TBTB_SUIVI && window.TBTB_SUIVI.renvoyer) window.TBTB_SUIVI.renvoyer(r.num);
    finEdition(); m.hidden = true; dernierValide = r.num; $('btn-edit').hidden = false;
    output(r); $('done-text').textContent = `Reçu ${r.num} modifié.` + (ANDROID_PRINT ? ' Ticket corrigé envoyé à l\'imprimante.' : ' Le PDF corrigé est prêt.');
    $('done').hidden = ANDROID_PRINT;
    if (ANDROID_PRINT) { m.className = 'msg ok'; m.textContent = $('done-text').textContent; m.hidden = false; }
    return;
  }
  if (recus.some(x => x.num === r.num)) { m.className = 'msg err'; m.textContent = 'Ce reçu est déjà enregistré. Appuyez sur « Nouveau » ou « Modifier ce reçu ».'; m.hidden = false; return; }
  m.hidden = true;
  recus.unshift(r); save(); renderHist(); dernierValide = r.num; $('btn-edit').hidden = false;
  $('done-text').textContent = output(r);
  $('done').hidden = ANDROID_PRINT;
  if (ANDROID_PRINT) { m.className = 'msg ok'; m.textContent = $('done-text').textContent; m.hidden = false; }
});

/* Historique */
function renderHist() {
  const today = new Date().toDateString();
  const t = recus.filter(r => new Date(r.date).toDateString() === today);
  $('s-count').textContent = t.length;
  $('s-total').textContent = fmt(t.reduce((s, r) => s + r.somme, 0)) + ' F';
  $('s-colis').textContent = t.reduce((s, r) => s + (parseInt(r.colis) || 0), 0);
  const liste = filtre(), actif = !!($('g-nom').value.trim() || $('g-dest').value || $('g-du').value || $('g-au').value);
  $('h-body').innerHTML = liste.length ? liste.map(({ r, i }) => `<tr><td>${esc(r.num)}</td><td>${esc(showDate(r.date))}</td><td>${esc(r.nom)}</td><td>${esc(r.dest || '')}</td><td>${esc(r.tel || '')}</td><td>${esc(r.colis)}</td><td class="num">${fmt(r.somme)} F</td><td style="white-space:nowrap">${ANDROID_PRINT ? `<button class="mini" data-i="${i}" data-a="print">Réimprimer</button>` : `<button class="mini" data-i="${i}" data-a="print">Imprimer</button> <button class="mini" data-i="${i}" data-a="pdf">PDF</button>`} <button class="mini" data-i="${i}" data-a="edit">Modifier</button> <button class="mini" data-i="${i}" data-a="del">Supprimer</button></td></tr>`).join('')
    : `<tr><td colspan="8" style="color:var(--muted)">${actif ? 'Aucun reçu ne correspond à cette recherche.' : 'Aucun reçu pour l\'instant. Les reçus validés apparaîtront ici.'}</td></tr>`;
  renderGroupe(liste.map(x => x.r));
}
/* Recherche : nom du client (les noms qui commencent par les lettres tapées) et/ou dates du… au….
   Les noms sont comparés sans majuscules, accents ni espaces en trop (« Diop » = « diop »). */
const normNom = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/* Destination : clé de comparaison. Les anciens reçus « S’enthiou Bambay » comptent avec « S’enthiou Bambaye » */
const ANCIENNES_VILLES = { "s'enthiou bambay": "s'enthiou bambaye" };
const destKey = s => { const k = normNom(s).replace(/[’‘`]/g, "'"); return ANCIENNES_VILLES[k] || k; };
const jour = v => { const d = new Date(v); return isNaN(d) ? '' : toLocalInput(d).slice(0, 10); };
function filtre() {
  const key = normNom($('g-nom').value), dest = destKey($('g-dest').value);
  let du = $('g-du').value, au = $('g-au').value;
  if (du && au && du > au) [du, au] = [au, du];
  return recus.map((r, i) => ({ r, i })).filter(({ r }) => {
    const j = jour(r.date);
    return (!key || normNom(r.nom).startsWith(key)) && (!dest || destKey(r.dest) === dest) && (!du || j >= du) && (!au || j <= au);
  });
}
const totaux = items => ({ colis: items.reduce((s, r) => s + (parseInt(r.colis) || 0), 0), somme: items.reduce((s, r) => s + (Number(r.somme) || 0), 0) });
/* Relevé : seulement si la recherche ne contient qu'un seul client */
function groupe(list) {
  if (!normNom($('g-nom').value)) return null;
  const items = (list || filtre().map(x => x.r)).slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  if (!items.length) return { items };
  if (new Set(items.map(r => normNom(r.nom))).size > 1) return { items, plusieurs: true };
  const d = r => showDate(r.date).slice(0, 10), from = d(items[0]), to = d(items[items.length - 1]);
  return Object.assign({ nom: items[items.length - 1].nom, items, periode: from === to ? from : `${from} au ${to}` }, totaux(items));
}
function renderGroupe(list) {
  list = list || filtre().map(x => x.r);
  /* Liste des destinations : celles de la caisse, puis les autres déjà utilisées dans les reçus */
  const sel = $('g-dest'), choix = sel.value, villes = new Map();
  [...$('f-dest-sel').options].forEach(o => { if (o.value && o.value !== '*') villes.set(destKey(o.value), o.value); });
  recus.forEach(r => { const k = destKey(r.dest); if (k && !villes.has(k)) villes.set(k, r.dest); });
  sel.innerHTML = '<option value="">Toutes les destinations</option>' + [...villes.values()].map(v => `<option>${esc(v)}</option>`).join('');
  sel.value = choix;
  const g = groupe(list), s = $('g-sum'), t = totaux(list), n = list.length;
  const resume = `${n} reçu${n > 1 ? 's' : ''} · ${t.colis} colis · ${fmt(t.somme)} F CFA`;
  if (!n) { s.className = 'msg err'; s.textContent = recus.length ? 'Aucun reçu ne correspond. Changez le nom, la destination ou les dates.' : 'Aucun reçu pour l\'instant.'; }
  else if (g && g.plusieurs) { s.className = 'msg'; s.textContent = resume + '. Plusieurs clients correspondent : choisissez le nom complet dans la liste pour imprimer son relevé.'; }
  else { s.className = 'msg ok'; s.textContent = resume + (g ? ' pour ' + g.nom : '') + ($('g-dest').value ? ' vers ' + $('g-dest').value : '') + '.'; }
  $('g-print').disabled = !(g && g.items.length && !g.plusieurs);
  $('g-plist').disabled = !n;
  const b = $('g-del'); b.disabled = !n; b.dataset.ok = ''; b.classList.remove('danger');
  b.textContent = n === recus.length ? "Supprimer tout l'historique" : `Supprimer ${n > 1 ? 'ces ' + n + ' reçus' : 'ce reçu'}`;
}
/* Suppression : il faut appuyer deux fois (la 2e fois pour confirmer, dans les 5 secondes) */
function confirmer(btn, label, action) {
  if (btn.dataset.ok === '1') { action(); return; }
  const old = btn.textContent; btn.dataset.ok = '1'; btn.textContent = label; btn.classList.add('danger');
  setTimeout(() => { if (btn.isConnected && btn.dataset.ok === '1') { btn.dataset.ok = ''; btn.textContent = old; btn.classList.remove('danger'); } }, 5000);
}
/* Reçus pas encore partis vers le suivi à distance (seulement si la caisse y est connectée) */
function nonEnvoyes(list) {
  try {
    if (!localStorage.getItem('tbtb_suivi_actif') && !localStorage.getItem('tbtb_suivi_jeton')) return [];
    const ok = new Set(JSON.parse(localStorage.getItem('tbtb_suivi_envoyes')) || []);
    return list.filter(r => !ok.has(r.num));
  } catch (e) { return []; }
}
function supprimer(list) {
  const s = $('g-sum'), bloques = nonEnvoyes(list);
  if (bloques.length) {
    renderHist(); s.className = 'msg err';
    s.textContent = `${bloques.length > 1 ? bloques.length + ' de ces reçus ne sont' : "Ce reçu n'est"} pas encore envoyé${bloques.length > 1 ? 's' : ''} au suivi à distance. Appuyez sur « Envoyer maintenant » (plus bas), puis recommencez.`;
    return;
  }
  save();   // garde le dernier numéro avant de supprimer
  const del = new Set(list.map(r => r.num)); recus = recus.filter(r => !del.has(r.num)); save();
  /* Les reçus déjà envoyés sont aussi retirés du suivi à distance (envoi dès qu'il y a internet) */
  if (window.TBTB_SUIVI) window.TBTB_SUIVI.supprimer(list.map(r => r.num));
  renderHist(); s.className = 'msg ok'; s.textContent = `${list.length} reçu${list.length > 1 ? 's supprimés' : ' supprimé'} de cette caisse.`;
}
$('g-del').onclick = () => { const list = filtre().map(x => x.r); if (!list.length) return;
  confirmer($('g-del'), `Appuyez encore pour supprimer ${list.length > 1 ? 'les ' + list.length + ' reçus' : 'le reçu'}`, () => supprimer(list)); };
function releveText(g) {
  const E = window.TBTB.ENTREPRISE, L = '--------------------------------';
  const line = (a, b) => { a = String(a); b = String(b || '—'); return a + ' '.repeat(Math.max(1, 32 - a.length - b.length)) + b + '\n'; };
  let t = `        ${E.sigle}\n${E.nom}\n${E.gerant}\n${E.tel}\n${L}\n      ${g.titre ? normNom(g.titre).toUpperCase() : 'RELEVE CLIENT'}\n${L}\n`;
  (g.entete || [['Nom', g.nom]]).forEach(([a, b]) => { t += line(a, b); });
  t += line('Période', g.periode) + line('Reçus', g.items.length) + L + '\n';
  g.items.forEach(r => { t += line(r.num, fmt(r.somme) + ' F') + `${[showDate(r.date), g.liste ? r.nom : '', r.dest, r.colis].filter(Boolean).join(' ')}\n`; });
  t += L + '\n' + line('Total colis', g.colis) + line('Total', fmt(g.somme) + ' F CFA');
  t += `\nArrêté à la somme de ${lettres(g.somme)} francs CFA.\n${L}\n   ${E.slogan}\nMerci de votre confiance.\n\n\n`;
  return t;
}
function releveHTML(g) {
  const E = window.TBTB.ENTREPRISE;
  return `<div class="t-c"><div class="t-logo">${window.TBTB_LOGO ? `<img class="t-img" src="${window.TBTB_LOGO}" alt="">` : truck}</div><div class="t-name">${E.sigle}</div>
    <div class="t-sub">${E.nom}</div><div class="t-djily">${E.gerant}</div>${(E.telEnBas ? [E.lignes, E.adresse, E.tel] : [E.tel, E.lignes, E.adresse]).map(v => `<div class="t-sub">${v}</div>`).join('')}</div>
  <hr class="t-hr"><div class="t-c t-title">${esc(g.titre || 'Relevé client')}</div>
  ${(g.entete || [['Nom', g.nom]]).map(([a, b]) => `<div class="t-line"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}<div class="t-line"><span>Période</span><b>${esc(g.periode)}</b></div>
  <div class="t-line"><span>Reçus</span><b>${g.items.length}</b></div><hr class="t-hr">
  ${g.items.map(r => `<div class="t-line"><b>${esc(r.num)}</b><b>${fmt(r.somme)} F</b></div><div class="t-sub">${esc([showDate(r.date), g.liste ? r.nom : '', r.dest, r.colis].filter(Boolean).join(' · '))}</div>`).join('<div style="height:4px"></div>')}
  <hr class="t-hr"><div class="t-line"><span>Total colis</span><b>${g.colis}</b></div>
  <div class="t-line t-total"><span>Total</span><b>${fmt(g.somme)} F CFA</b></div>
  <div class="t-words">Arrêté à la somme de ${lettres(g.somme)} francs CFA.</div>
  <div class="t-c t-foot"><b>${E.slogan}</b><br>Merci de votre confiance.</div>`;
}
async function printReleve(g) {
  if (ANDROID_PRINT) {
    if (typeof window.Android.printRaw === 'function') {
      let img = null; try { img = await window.TBTB.releveEscPos(g); } catch (e) {}
      if (img) { window.Android.printRaw('base64,' + img); return; }
    }
    window.Android.printReceipt(releveText(g)); return;
  }
  $('print-area').innerHTML = '<div class="ticket">' + releveHTML(g) + '</div>';
  setTimeout(() => window.print(), 50);
}
['g-nom', 'g-du', 'g-au'].forEach(id => $(id).addEventListener('input', renderHist));
/* Historique : dès la première lettre, liste des clients dont le nom commence par ces lettres (ordre alphabétique) */
function suggHist() {
  const box = $('g-sugg'), key = normNom($('g-nom').value);
  if (!key) { box.hidden = true; return; }
  const list = clientsConnus().filter(([k]) => k.startsWith(key) && k !== key).map(([, n]) => n).sort((a, b) => a.localeCompare(b, 'fr')).slice(0, 8);
  box.innerHTML = list.map(n => `<button type="button" role="option" tabindex="-1">${esc(n)}</button>`).join('');
  box.hidden = !list.length;
}
$('g-nom').addEventListener('input', suggHist);
$('g-nom').addEventListener('focus', suggHist);
$('g-nom').addEventListener('blur', () => setTimeout(() => { $('g-sugg').hidden = true; }, 150));
$('g-nom').addEventListener('keydown', e => { if (e.key === 'Escape') $('g-sugg').hidden = true; });
$('g-sugg').addEventListener('mousedown', e => {
  const b = e.target.closest('button'); if (!b) return;
  e.preventDefault(); $('g-nom').value = b.textContent; $('g-sugg').hidden = true; renderHist(); $('g-nom').blur();
});
$('g-dest').addEventListener('change', renderHist);
['g-du', 'g-au'].forEach(id => $(id).addEventListener('change', renderHist));
document.querySelectorAll('#grp .chips [data-p]').forEach(b => b.addEventListener('click', () => {
  const now = new Date(), d = n => { const x = new Date(now); x.setDate(x.getDate() - n); return jour(x); }, p = b.dataset.p;
  const [du, au] = p === 'today' ? [d(0), d(0)] : p === 'yday' ? [d(1), d(1)] : p === '7' ? [d(6), d(0)] : p === 'month' ? [d(0).slice(0, 8) + '01', d(0)] : ['', ''];
  if (p === 'all') { $('g-nom').value = ''; $('g-dest').value = ''; }
  $('g-du').value = du; $('g-au').value = au; renderHist();
}));
/* Liste affichée par la recherche (ex. une destination sur une période), imprimée sur un seul ticket */
function listeGroupe() {
  const items = filtre().map(x => x.r).sort((a, b) => new Date(a.date) - new Date(b.date));
  if (!items.length) return null;
  const fr = v => v.split('-').reverse().join('/'), d = r => showDate(r.date).slice(0, 10);
  let du = $('g-du').value, au = $('g-au').value; if (du && au && du > au) [du, au] = [au, du];
  const from = du ? fr(du) : d(items[0]), to = au ? fr(au) : d(items[items.length - 1]);
  return Object.assign({ titre: 'Liste des reçus', liste: true, nom: '', items, periode: from === to ? from : `${from} au ${to}`,
    entete: [['Destination', $('g-dest').value || 'Toutes'], ['Client', $('g-nom').value.trim() || 'Tous']] }, totaux(items));
}
$('g-plist').onclick = () => { const g = listeGroupe(); if (g) printReleve(g); };
$('g-print').onclick = () => { const g = groupe(); if (g && g.items.length && !g.plusieurs) printReleve(g); };

$('h-body').addEventListener('click', async e => {
  const b = e.target.closest('button[data-i]'); if (!b) return;
  const r = recus[+b.dataset.i];
  if (b.dataset.a === 'del') { confirmer(b, 'Confirmer ?', () => supprimer([r])); return; }
  if (b.dataset.a === 'edit') { modifier(r); return; }
  if (ANDROID_PRINT) { printViaRawBT(r); return; }
  if (b.dataset.a === 'print') { printTicket(r); return; }
  makePDF(r);
  if (navigator.canShare && navigator.canShare({ files: [lastFile] })) { try { await navigator.share({ files: [lastFile], title: lastFile.name }); return; } catch (err) { return; } }
  const a = document.createElement('a'); a.href = lastUrl; a.download = lastFile.name; document.body.appendChild(a); a.click(); a.remove();
});

/* Onglets */
function tab(which) {
  const isNew = which === 'new';
  $('tab-new').setAttribute('aria-selected', isNew); $('tab-hist').setAttribute('aria-selected', !isNew);
  $('view-new').hidden = !isNew; $('view-hist').hidden = isNew;
  if (!isNew) renderHist();
}
$('tab-new').onclick = () => tab('new'); $('tab-hist').onclick = () => tab('hist');

/* Installation hors ligne (téléphone) */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

/* Logo en mémoire (data URL) pour l'aperçu, le PDF et l'impression */
fetch('assets/logo-ticket.jpg').then(r => r.ok ? r.blob() : null).then(b => {
  if (!b) return; const fr = new FileReader();
  fr.onload = () => { window.TBTB_LOGO = fr.result; render(); }; fr.readAsDataURL(b);
}).catch(() => {});

resetForm(); renderHist();