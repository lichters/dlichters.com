(function () {
  'use strict';
  var W = document.body.getAttribute('data-wurzel') || '';
  var DESIGNS = {
    soul: { name: 'Light for the Soul', bild: 'img/design-soul.jpg', idx: 6 },
    son: { name: 'Son', bild: 'img/design-son.jpg', idx: 7 },
    daughter: { name: 'Daughter of the King', bild: 'img/design-daughter.jpg', idx: 8 }
  };
  var REIHE = ['soul', 'son', 'daughter'];
  var EINZEL = 3999, SCHUTZ = 799, MITGLIED = 300;
  function bundle(n) { if (n <= 0) return 0; if (n === 1) return 3999; if (n === 2) return 6799; return 8999 + (n - 3) * 2999; }
  function geld(c) { return '$' + (c / 100).toFixed(2); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function lies(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function schreib(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* Toast */
  var toastZeit;
  function toast(t) {
    var el = $('.toast'); if (!el) return;
    el.textContent = t; el.classList.add('an');
    clearTimeout(toastZeit); toastZeit = setTimeout(function () { el.classList.remove('an'); }, 3200);
  }

  /* Lucky 6 an/aus (nur Vorschau): ?lucky6=0 oder 1, sonst gespeichert, ab Werk an */
  var q = new URLSearchParams(location.search);
  if (q.has('lucky6')) schreib('hl_l6', q.get('lucky6') !== '0');
  var l6 = lies('hl_l6', true);
  function l6Setzen(an, url) {
    l6 = an; schreib('hl_l6', an);
    document.body.classList.toggle('mit-l6', an);
    document.body.classList.toggle('ohne-l6', !an);
    $$('[data-l6-knopf]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-l6-knopf') === '1') === an)); });
    if (url) { var u = new URL(location.href); u.searchParams.set('lucky6', an ? '1' : '0'); history.replaceState(null, '', u); }
    korbZeigen();
  }
  $$('[data-l6-knopf]').forEach(function (b) { b.addEventListener('click', function () { l6Setzen(b.getAttribute('data-l6-knopf') === '1', true); }); });

  /* Galerie */
  var band = $('[data-band]');
  function zuBild(i, sanft) { if (!band) return; band.scrollTo({ left: i * band.clientWidth, behavior: sanft === false ? 'auto' : 'smooth' }); }
  if (band) {
    var bilder = $$('img', band), punkte = $$('.galerie__punkte button'), zahl = $('[data-bildnr]');
    var aktuell = 0;
    band.addEventListener('scroll', function () {
      var i = Math.round(band.scrollLeft / band.clientWidth);
      if (i === aktuell) return; aktuell = i;
      if (zahl) zahl.textContent = String(i + 1);
      punkte.forEach(function (p, k) { p.setAttribute('aria-current', String(k === i)); });
    }, { passive: true });
    punkte.forEach(function (p, k) { p.addEventListener('click', function () { zuBild(k); }); });
    var l = $('.galerie__pfeil--l'), r = $('.galerie__pfeil--r');
    if (l) l.addEventListener('click', function () { zuBild(Math.max(0, aktuell - 1)); });
    if (r) r.addEventListener('click', function () { zuBild(Math.min(bilder.length - 1, aktuell + 1)); });
  }

  /* Stufen und Designs */
  var stufe = 2, wahl = ['soul', 'soul', 'soul'];
  var designs = $('[data-designs]');
  function designsZeigen() {
    if (!designs) return;
    var html = '<p class="wahl-titel">' + (stufe === 1 ? 'Choose your design' : 'Choose a design for each box') + '</p>';
    for (var i = 0; i < stufe; i++) {
      html += '<div class="design-zeile"><span class="design-zeile__nr">' + (stufe === 1 ? 'Design' : 'Box ' + (i + 1)) + '</span><div class="design-zeile__wahl">';
      REIHE.forEach(function (d) {
        html += '<button type="button" class="muster" data-box="' + i + '" data-design="' + d + '" aria-pressed="' + (wahl[i] === d) + '" aria-label="' + DESIGNS[d].name + '"><img src="' + W + DESIGNS[d].bild + '" alt="" width="40" height="40"></button>';
      });
      html += '<span class="design-zeile__name">' + DESIGNS[wahl[i]].name + '</span></div></div>';
    }
    designs.innerHTML = html;
  }
  function preiseZeigen() {
    var p = geld(bundle(stufe));
    $$('[data-knopfpreis]').forEach(function (e) { e.textContent = p; });
  }
  $$('.stufe').forEach(function (s) {
    s.addEventListener('click', function () {
      stufe = parseInt(s.getAttribute('data-stufe'), 10);
      $$('.stufe').forEach(function (t) { t.setAttribute('aria-checked', String(t === s)); });
      designsZeigen(); preiseZeigen();
    });
  });
  if (designs) {
    designs.addEventListener('click', function (e) {
      var b = e.target.closest('.muster'); if (!b) return;
      var i = parseInt(b.getAttribute('data-box'), 10), d = b.getAttribute('data-design');
      wahl[i] = d; designsZeigen(); zuBild(DESIGNS[d].idx);
    });
    designsZeigen(); preiseZeigen();
  }

  /* Korb */
  var korb = lies('hl_korb', { zeilen: {}, schutz: true, abo: false });
  function stueck() { var n = 0; for (var d in korb.zeilen) n += korb.zeilen[d]; return n; }
  function speichern() { schreib('hl_korb', korb); korbZeigen(); }
  function korbZeigen() {
    var n = stueck();
    $$('.korb-zahl').forEach(function (e) { e.textContent = n ? String(n) : ''; });
    var mitte = $('[data-korb-mitte]'), unten = $('[data-korb-unten]');
    if (!mitte) return;
    if (!n) {
      mitte.innerHTML = '<div class="korb__leer"><p>Your cart is empty.</p><a class="knopf knopf--schmal" href="' + W + 'products/read-me-whenever-bible-verse-box/index.html">Shop the Verse Box</a></div>';
      unten.hidden = true; return;
    }
    unten.hidden = false;
    var voll = n * EINZEL, b = bundle(n), spar = voll - b;
    var html = '';
    if (l6) html += '<p class="korb__l6">Lucky 6: this order has a 1 in 6 chance to be free.</p>';
    html += '<div class="korb__balken">' + (n >= 2 ? 'Free shipping unlocked' : 'Add 1 more box for free shipping') + '<div><i style="width:' + (n >= 2 ? 100 : 50) + '%"></i></div></div>';
    REIHE.forEach(function (d) {
      var m = korb.zeilen[d]; if (!m) return;
      html += '<div class="korb__zeile"><img src="' + W + DESIGNS[d].bild + '" alt="" width="64" height="64"><div><p class="korb__name">Read Me Whenever Bible Verse Box</p><p class="korb__design">' + DESIGNS[d].name + '</p>' +
        '<div class="menge"><button type="button" data-minus="' + d + '" aria-label="One less">&minus;</button><span>' + m + '</span><button type="button" data-plus="' + d + '" aria-label="One more">+</button></div></div>' +
        '<p class="korb__preis">' + geld(m * EINZEL) + '</p></div>';
    });
    html += '<label class="korb__extra"><input type="checkbox" data-schutz' + (korb.schutz ? ' checked' : '') + '><span><b>Shipping Protection</b><span>Lost or stolen package? We send a new one or refund you.</span></span><em>' + geld(SCHUTZ) + '</em></label>';
    var monat = b;
    html += '<label class="korb__extra"><input type="checkbox" data-abo' + (korb.abo ? ' checked' : '') + '><span><b>Member discount: save $3.00 today</b><span>Then this order ships again every month for ' + geld(monat) + ' until you cancel. Cancel anytime.</span></span><em>&minus;' + geld(MITGLIED) + '</em></label>';
    var summe = b + (korb.schutz ? SCHUTZ : 0) - (korb.abo ? MITGLIED : 0);
    html += '<div class="korb__summen"><div><span>Boxes (' + n + ')</span><span>' + geld(voll) + '</span></div>' +
      (spar > 0 ? '<div class="spar"><span>Bundle &amp; Save</span><span>&minus;' + geld(spar) + '</span></div>' : '') +
      (korb.schutz ? '<div><span>Shipping Protection</span><span>' + geld(SCHUTZ) + '</span></div>' : '') +
      (korb.abo ? '<div class="spar"><span>Member discount</span><span>&minus;' + geld(MITGLIED) + '</span></div>' : '') +
      (n >= 2 ? '<div><span>Shipping</span><span>Free</span></div>' : '') +
      '<div class="gesamt"><span>Subtotal</span><span>' + geld(summe) + '</span></div></div>';
    mitte.innerHTML = html;
    $$('[data-summe]').forEach(function (e) { e.textContent = geld(summe); });
  }
  var korbEl = $('.korb');
  function korbAuf() { if (!korbEl) return; korbZeigen(); korbEl.classList.add('offen'); document.body.classList.add('zu'); var x = $('[data-korb-zu]'); if (x) x.focus(); }
  function korbZu() { if (!korbEl) return; korbEl.classList.remove('offen'); document.body.classList.remove('zu'); }
  $$('[data-korb-auf]').forEach(function (b) { b.addEventListener('click', korbAuf); });
  $$('[data-korb-zu]').forEach(function (b) { b.addEventListener('click', korbZu); });
  if (korbEl) {
    korbEl.addEventListener('click', function (e) {
      var p = e.target.closest('[data-plus]'), m = e.target.closest('[data-minus]');
      if (p) { var d = p.getAttribute('data-plus'); korb.zeilen[d] = (korb.zeilen[d] || 0) + 1; speichern(); }
      if (m) { var d2 = m.getAttribute('data-minus'); korb.zeilen[d2] = (korb.zeilen[d2] || 0) - 1; if (korb.zeilen[d2] <= 0) delete korb.zeilen[d2]; speichern(); }
    });
    korbEl.addEventListener('change', function (e) {
      if (e.target.matches('[data-schutz]')) { korb.schutz = e.target.checked; speichern(); }
      if (e.target.matches('[data-abo]')) { korb.abo = e.target.checked; speichern(); }
    });
  }
  $$('[data-kasse]').forEach(function (b) { b.addEventListener('click', function () { toast('Preview only: checkout opens when the store goes live.'); }); });
  function kaufen() {
    for (var i = 0; i < stufe; i++) korb.zeilen[wahl[i]] = (korb.zeilen[wahl[i]] || 0) + 1;
    speichern(); korbAuf();
  }
  $$('[data-kaufen]').forEach(function (b) { b.addEventListener('click', kaufen); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { korbZu(); menueZu(); } });

  /* Menue */
  var menue = $('.menue');
  function menueZu() { if (menue) { menue.classList.remove('offen'); document.body.classList.remove('zu'); } }
  $$('[data-menue-auf]').forEach(function (b) { b.addEventListener('click', function () { menue.classList.add('offen'); document.body.classList.add('zu'); }); });
  $$('[data-menue-zu]').forEach(function (b) { b.addEventListener('click', menueZu); });

  /* Leiste unten: erst, wenn der Kaufknopf oben aus dem Bild ist */
  var haupt = $('.kauf [data-kaufen]'), sticky = $('.sticky');
  if (haupt && sticky && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var e = es[0];
      sticky.classList.toggle('an', !e.isIntersecting && e.boundingClientRect.top < 0);
    }).observe(haupt);
  }

  /* Formulare der Vorschau */
  $$('form[data-vorschau]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); toast('Preview only: in the live store this message goes to our support inbox.'); }); });
  $$('[data-nachsehen]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); toast('Preview only: order lookup works in the live store.'); }); });

  l6Setzen(l6, false);
})();
