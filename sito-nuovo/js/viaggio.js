/* PLEASURE PROFESSIONAL LUXURY · anteprima · KP-2026-002
   Il viaggio in zoom: lo scroll non porta in giù, porta dentro la scena.
   Nel ciclo si toccano solo transform e opacity. Nessuna libreria.
   Senza questo file, o con «riduci movimento», la pagina resta ferma e leggibile dall'alto in basso. */
(function () {
  'use strict';
  var radice = document.documentElement;
  var pista = document.getElementById('viaggio');
  var scena = pista && pista.querySelector('.scena');
  if (!pista || !scena) return;

  var q = new URLSearchParams(location.search);
  var mqFermo = window.matchMedia('(prefers-reduced-motion: reduce)');
  var forzaFermo = q.get('fermo') === '1';

  var tappe = [].slice.call(scena.querySelectorAll('.tappa')).map(function (el, i) {
    return { i: i, el: el, zoom: el.querySelector('.tappa-zoom'), cont: el.querySelector('.tappa-contenuto'),
      deco: el.querySelector('.tappa-deco'), pan: 0, A: 0, D: 0, vista: null, inerte: null };
  });
  var foglia = scena.querySelector('.foglia-grande');
  var calore = scena.querySelector('.fondo-calore');
  var ombre = scena.querySelector('.fondo-ombre');
  var puntini = [].slice.call(scena.querySelectorAll('.punti a'));
  var foglioline = [];
  [['lontane', 0.045, 0.52, 1.22, 0.92, 1.12], ['medie', 0.085, 0.58, 1.3, 0.88, 1.35], ['vicine', 0.15, 0.7, 1.45, 0.82, 1.9]].forEach(function (p) {
    [].forEach.call(scena.querySelectorAll('.foglioline.' + p[0] + ' .fl'), function (el) {
      var a = parseFloat(el.dataset.ang) * Math.PI / 180;
      foglioline.push({ el: el, cos: Math.cos(a), sin: Math.sin(a), fase: parseFloat(el.dataset.fase), passo: p[1], r0: p[2], r1: p[3], s0: p[4], s1: p[5] });
    });
  });

  var W = 0, H = 0, piccolo = false, attivo = false;
  var TRANS = 0.95, SOSTA = 0.5;          // in altezze di schermo
  var meta = 0, pos = 0, ultimoT = 0, inCorso = false, totale = 0;
  var tocco = window.matchMedia('(pointer: coarse)').matches;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function esceLento(t) { return t * t * t; }                 // accelera: la camera passa oltre
  function arriva(t) { t = 1 - t; return 1 - t * t * t; }      // rallenta: ci si ferma dentro
  function morbido(t) { return t * t * (3 - 2 * t); }

  /* ---------- misure: fuori dal ciclo ---------- */
  function misura() {
    W = scena.clientWidth; H = scena.clientHeight;
    piccolo = W < 700;
    var y = 0;
    tappe.forEach(function (t) {
      t.cont.style.transform = '';
      t.zoom.classList.remove('alta');
      var h = t.cont.offsetHeight;
      t.pan = Math.max(0, h - H);
      if (t.pan > 0) t.zoom.classList.add('alta');
      t.A = y;
      t.D = y + SOSTA * H + t.pan * 1.15;
      y = t.D + TRANS * H;
    });
    var ultima = tappe[tappe.length - 1];
    totale = ultima.D;
    pista.style.setProperty('--pista', Math.round(totale + H) + 'px');
    if (foglia) { var cs = getComputedStyle(foglia); foglia._w = parseFloat(cs.width) || Math.min(W * 1.04, 820) * 2; foglia._ox = parseFloat(cs.left) || 0; foglia._oy = parseFloat(cs.top) || 0; }   // larghezza disegnata (il doppio di quella a riposo) e posto, letti dal CSS
  }

  /* ---------- un fotogramma ---------- */
  function disegna(y) {
    var Sin = piccolo ? 0.8 : 0.64, Sout = piccolo ? 1.75 : 2.7;
    var indice = 0, n = tappe.length;
    for (var k = 0; k < n; k++) {
      var t = tappe[k], s = 1, o = 1, pan = 0, ds = 1, dop = 1, vista = true, fase;
      if (y < t.A) {                                   // sta arrivando
        var e = (y - (t.A - TRANS * H)) / (TRANS * H);
        var a = clamp((e - 0.46) / 0.54);
        s = Sin + (1 - Sin) * arriva(a); o = a < 1 ? Math.pow(a, 1.3) : 1;
        vista = a > 0; fase = e;
        if (k === n - 1) {                             // la copertina ardesia cresce dal centro fino a riempire lo schermo
          var c = clamp((e - 0.18) / 0.82);
          ds = 0.06 + 0.94 * morbido(c) ; dop = clamp(c * 5); vista = c > 0;
          var a6 = clamp((e - 0.62) / 0.38); s = 0.86 + 0.14 * arriva(a6); o = a6;
        } else { ds = s; dop = o; }
      } else if (y <= t.D) {                           // sosta: piccolo respiro, e scorrimento se il contenuto è alto
        var hp = t.D > t.A ? (y - t.A) / (t.D - t.A) : 0;
        s = 1 + 0.03 * hp; pan = -t.pan * morbido(hp); ds = s;
      } else {                                         // si entra dentro e la tappa resta alle spalle
        var x = (y - t.D) / (TRANS * H);
        var b = clamp(x / 0.52);
        s = 1.03 + (Sout - 1.03) * esceLento(b); o = 1 - Math.pow(b, 0.9); pan = -t.pan;
        vista = b < 1; ds = s; dop = o;
        if (k === 0) vista = x < 1;
        if (k === n - 1) { s = 1.03; o = 1; vista = true; dop = 1; ds = 1; }
      }
      if (y >= t.A - TRANS * H * 0.5) indice = k;

      if (vista !== t.vista) { t.vista = vista; t.el.classList.toggle('vista', vista); }
      var inerte = !(vista && o > 0.5);
      if (inerte !== t.inerte) { t.inerte = inerte; if (inerte) t.el.setAttribute('inert', ''); else t.el.removeAttribute('inert'); }
      if (!vista) continue;
      t.zoom.style.transform = 'scale(' + s.toFixed(4) + ')';
      t.zoom.style.opacity = o.toFixed(3);
      if (t.pan > 0) t.cont.style.transform = 'translate3d(0,' + pan.toFixed(1) + 'px,0)';
      if (t.deco && k !== 0) {
        t.deco.style.transform = 'scale(' + ds.toFixed(4) + ')';
        t.deco.style.opacity = dop.toFixed(3);
      }
    }

    /* tappa 1 → 2: si entra nella foglia grande */
    if (foglia) {
      var t0 = tappe[0];
      var hp0 = clamp(t0.D > 0 ? y / t0.D : 1);
      var xf = clamp((y - t0.D) / (TRANS * H));
      var z = 1 + 0.05 * hp0 + (piccolo ? 3.6 : 5.6) * xf * xf;
      var w0 = foglia._w / 2;                                     // larghezza a riposo
      var px = w0 * 0.47, py = w0 * 0.3;                          // perno: il corpo della foglia
      var m = morbido(clamp(xf * 1.15));
      var cx = px + (W / 2 - foglia._ox - px) * m, cy = py + (H / 2 - foglia._oy - py) * m;
      foglia.style.transform = 'translate3d(' + (cx - px * z).toFixed(1) + 'px,' + (cy - py * z).toFixed(1) + 'px,0) scale(' + (0.5 * z).toFixed(4) + ')';
      foglia.style.opacity = (1 - morbido(clamp((xf - 0.3) / 0.36))).toFixed(3);
    }

    /* tre piani di foglioline: le lontane piano, le vicine veloci, fino a uscire ai lati */
    var giri = y / H, cxs = W / 2, cys = H / 2, fascia = piccolo ? 0.62 : 0.36;   // le foglioline stanno lontane dalla fascia del testo
    for (var j = 0; j < foglioline.length; j++) {
      var f = foglioline[j];
      var u = f.fase + giri * f.passo; u -= Math.floor(u);
      var R = f.r0 + (f.r1 - f.r0) * u * u;
      var sc = f.s0 + (f.s1 - f.s0) * u * u;
      var op = clamp(u / 0.12) * clamp((1 - u) / 0.1);
      f.el.style.transform = 'translate3d(' + (cxs + f.cos * R * cxs).toFixed(1) + 'px,' + (cys + (f.sin < 0 ? -1 : 1) * (fascia + (1 - fascia) * Math.abs(f.sin)) * R * cys).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      f.el.style.opacity = op.toFixed(3);
    }

    /* il crema si scalda appena nella tappa del cuore */
    if (calore && tappe[2]) {
      var c3 = tappe[2], k3;
      if (y < c3.A) k3 = clamp(1 - (c3.A - y) / (TRANS * H));
      else if (y <= c3.D) k3 = 1;
      else k3 = clamp(1 - (y - c3.D) / (TRANS * H * 0.8));
      calore.style.opacity = morbido(k3).toFixed(3);
    }
    if (ombre) ombre.style.transform = 'translate3d(0,' + (-giri * 9).toFixed(1) + 'px,0)';

    if (indice !== disegna.indice) {
      disegna.indice = indice;
      puntini.forEach(function (p, i) { if (i === indice) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current'); });
      radice.classList.toggle('su-ardesia', indice === n - 1);
    }
    radice.classList.toggle('partito', y > H * 0.12);
    var ta = tappe[indice], via = ta.pan > 0 && y > ta.A - TRANS * H * 0.3 && y < ta.D - 6;
    if (via !== disegna.via) { disegna.via = via; radice.classList.toggle('punti-via', via); }
  }

  /* ---------- ciclo: parte solo quando lo scroll cambia, si ferma quando è arrivato ---------- */
  var tempi = [], livello = 0, livelloFisso = false, attesa = 0;
  function passo(ora) {
    var dt = ultimoT ? Math.min(64, ora - ultimoT) : 16; ultimoT = ora;
    var k = 1 - Math.exp(-dt / (tocco ? 55 : 95));
    pos += (meta - pos) * k;
    if (Math.abs(meta - pos) < 0.4) pos = meta;
    disegna(pos);
    controllaFluidita(dt);
    if (pos !== meta) requestAnimationFrame(passo); else { inCorso = false; ultimoT = 0; }
  }
  function alloScroll() {
    meta = Math.max(0, Math.min(totale, window.scrollY - pista.offsetTop));
    if (!inCorso && attivo) { inCorso = true; requestAnimationFrame(passo); }
  }

  /* ---------- alleggerire, solo se il sito rallenta. Ordine di Luce: 1 grana · 2 sfocatura lontane · 3 ombre che scivolano ---------- */
  function mettiLivello(n) {
    livello = Math.max(0, Math.min(3, n));
    radice.classList.remove('leggero-1', 'leggero-2', 'leggero-3');
    if (livello) radice.classList.add('leggero-' + livello);
    radice.dataset.leggero = String(livello);
  }
  function controllaFluidita(dt) {
    if (livelloFisso || livello >= 3) return;
    if (attesa > 0) { attesa--; return; }
    tempi.push(dt);
    if (tempi.length < 45) return;
    var ordinati = tempi.slice().sort(function (a, b) { return a - b; });
    tempi.length = 0;
    if (ordinati[22] > 24) { mettiLivello(livello + 1); attesa = 30; }   // mediana sotto i 42 fotogrammi al secondo circa
  }
  if (q.has('leggero')) { livelloFisso = true; mettiLivello(parseInt(q.get('leggero'), 10) || 0); }

  /* ---------- accendere e spegnere il viaggio ---------- */
  function accendi() {
    attivo = true;
    radice.classList.add('zoom');
    misura();
    allaPosizione();
  }
  function allaPosizione() {
    meta = Math.max(0, Math.min(totale, window.scrollY - pista.offsetTop)); pos = meta;
    disegna(pos);
  }
  function spegni() {
    attivo = false;
    radice.classList.remove('zoom', 'partito', 'su-ardesia', 'punti-via'); disegna.via = null;
    pista.style.removeProperty('--pista');
    tappe.forEach(function (t) {
      t.vista = t.inerte = null; t.el.classList.remove('vista'); t.el.removeAttribute('inert');
      [t.zoom, t.cont, t.deco].forEach(function (el) { if (el) { el.style.transform = ''; el.style.opacity = ''; } });
      t.zoom.classList.remove('alta');
    });
    if (foglia) { foglia.style.transform = ''; foglia.style.opacity = ''; }
    foglioline.forEach(function (f) { f.el.style.transform = ''; f.el.style.opacity = ''; });
    if (calore) calore.style.opacity = '';
    if (ombre) ombre.style.transform = '';
    disegna.indice = -1;
  }
  function scegli() { if (mqFermo.matches || forzaFermo) spegni(); else accendi(); }

  function vaiA(i, subito) {
    var t = tappe[i]; if (!t) return;
    if (!attivo) { t.el.scrollIntoView(); return; }
    var y = pista.offsetTop + t.A + (i === 0 ? 0 : 2);
    window.scrollTo({ top: y, behavior: subito ? 'auto' : 'smooth' });
  }

  window.addEventListener('scroll', alloScroll, { passive: true });
  var tr;
  window.addEventListener('resize', function () {
    clearTimeout(tr);
    tr = setTimeout(function () { if (!attivo) return; var w = scena.clientWidth, h = scena.clientHeight; if (w === W && Math.abs(h - H) < 120 && tocco) return; var fr = totale ? pos / totale : 0; misura(); window.scrollTo(0, pista.offsetTop + fr * totale); allaPosizione(); }, 150);
  });
  if (mqFermo.addEventListener) mqFermo.addEventListener('change', scegli);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (attivo) { misura(); allaPosizione(); } });
  window.addEventListener('load', function () { if (attivo) { misura(); allaPosizione(); } });

  /* puntini e collegamenti alle tappe */
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#tappa-"]');
    if (!a) return;
    var i = parseInt(a.getAttribute('href').slice(7), 10) - 1;
    if (!tappe[i]) return;
    ev.preventDefault();
    vaiA(i);
    var titolo = tappe[i].el.querySelector('h1,h2');
    if (titolo && a.classList.contains('salta')) { titolo.setAttribute('tabindex', '-1'); setTimeout(function () { titolo.focus({ preventScroll: true }); }, 700); }
  });

  /* ---------- catalogo ---------- */
  var cat = document.getElementById('catalogo');
  function apriCatalogo(dove) {
    if (!cat || !cat.showModal) { if (dove) location.hash = dove; return; }
    if (!cat.open) cat.showModal();
    radice.classList.add('catalogo-aperto');
    var sez = dove && document.getElementById(dove);
    cat.scrollTop = 0;
    if (sez) { sez.scrollIntoView({ block: 'start' }); sez.focus({ preventScroll: true }); }
    if (apriCatalogo.segna) apriCatalogo.segna();
  }
  if (cat) {
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('[data-apri-catalogo]');
      if (a) { ev.preventDefault(); apriCatalogo(a.getAttribute('data-apri-catalogo')); return; }
      if (ev.target.closest && ev.target.closest('[data-chiudi-catalogo]')) { cat.close(); return; }
      var l = ev.target.closest && ev.target.closest('.cat-nav a');
      if (l) { ev.preventDefault(); var s = document.getElementById(l.getAttribute('href').slice(1)); if (s) { s.scrollIntoView({ block: 'start', behavior: mqFermo.matches ? 'auto' : 'smooth' }); s.focus({ preventScroll: true }); } }
    });
    cat.addEventListener('close', function () { radice.classList.remove('catalogo-aperto'); });
    /* il selettore in alto mostra la linea che si sta guardando */
    var sezioni = [].slice.call(cat.querySelectorAll('.cat-linea')), voci = [].slice.call(cat.querySelectorAll('.cat-nav a')), barra = cat.querySelector('.cat-nav'), corrente = -1, attesaCat = false;
    var segna = function () {
      attesaCat = false;
      var soglia = cat.getBoundingClientRect().top + 130, i = 0;
      for (var k = 0; k < sezioni.length; k++) if (sezioni[k].getBoundingClientRect().top <= soglia) i = k;
      if (i === corrente) return;
      corrente = i;
      voci.forEach(function (v, k) { if (k === i) v.setAttribute('aria-current', 'true'); else v.removeAttribute('aria-current'); });
      if (barra && voci[i]) { var li = voci[i].parentNode, sx = li.offsetLeft - barra.offsetLeft - 2; if (sx < barra.scrollLeft || sx + li.offsetWidth > barra.scrollLeft + barra.clientWidth - 24) barra.scrollLeft = sx; }
    };
    cat.addEventListener('scroll', function () { if (!attesaCat) { attesaCat = true; requestAnimationFrame(segna); } }, { passive: true });
    apriCatalogo.segna = segna;
  }

  scegli();
  if (attivo && /^#tappa-\d$/.test(location.hash)) vaiA(parseInt(location.hash.slice(7), 10) - 1, true);

  /* per il collaudo */
  window.__viaggio = { costoFotogramma: function (n) { var t = performance.now(); for (var i = 0; i < n; i++) disegna(totale * i / n); var ms = (performance.now() - t) / n; disegna(pos); return ms; }, tappe: tappe, vaiA: vaiA, livello: function () { return livello; }, mettiLivello: mettiLivello, apriCatalogo: apriCatalogo,
    stato: function () { return { attivo: attivo, W: W, H: H, totale: totale, pos: pos, soste: tappe.map(function (t) { return [Math.round(t.A), Math.round(t.D), Math.round(t.pan)]; }) }; } };
})();
