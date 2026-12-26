/* Runs inside the dashboard's preview only: shows the finished page at once, and turns a click into "edit this". */
(function () {
  if (parent === window) return;
  var mm = window.matchMedia.bind(window), nop = function () {};
  window.matchMedia = function (q) { return /reduced-motion/.test(q) ? { matches: /reduce\)/.test(q), media: q, addEventListener: nop, removeEventListener: nop, addListener: nop, removeListener: nop } : mm(q); };
  try { sessionStorage.setItem('cmc-wait', '1'); sessionStorage.removeItem('cmc-slats'); } catch (e) { /* private mode */ }
  var edit = true, send = function (m) { parent.postMessage(Object.assign({ cms: 1 }, m), location.origin); };
  var key = function (s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); };
  var TEXT = 'h1,h2,h3,h4,h5,h6,p,li,a,button,blockquote,td,th,label,figcaption,b,span,small,strong,time';
  // the styles for people who prefer less movement, switched on for everyone in here
  var calm = function () {
    var walk = function (rules) { Array.prototype.forEach.call(rules, function (r) { if (r.media && /reduced-motion/.test(r.media.mediaText)) r.media.mediaText = /reduced-motion: *reduce/.test(r.media.mediaText) ? 'all' : 'not all'; else if (r.cssRules) walk(r.cssRules); }); };
    Array.prototype.forEach.call(document.styleSheets, function (s) { try { walk(s.cssRules); } catch (e) { /* a style sheet of another website */ } });
  };
  addEventListener('load', calm);
  addEventListener('DOMContentLoaded', function () {
    calm();
    var st = document.createElement('style');
    st.textContent = '.cms-edit [data-cms-over]{outline:2px solid #c9a227!important;outline-offset:3px;cursor:pointer!important}.cms-flash{outline:3px solid #eac64e!important;outline-offset:4px;transition:outline-color .8s}dialog.pop{pointer-events:none}.curtain{display:none!important}';
    document.head.append(st); document.documentElement.classList.add('cms-edit');
    var ready = function () { send({ type: 'ready', path: location.pathname, imgs: Array.prototype.map.call(document.querySelectorAll('main img'), function (i) { return i.getAttribute('src'); }) }); };
    if (document.readyState === 'complete') ready(); else { addEventListener('load', ready); setTimeout(ready, 2500); }
  });
  var over = null, target = function (e) { var t = e.target; if (!t || !t.closest) return null; return t.tagName === 'IMG' ? t : t.closest(TEXT) || t.querySelector && t.querySelector('img') || t; };
  document.addEventListener('mouseover', function (e) { if (over) over.removeAttribute('data-cms-over'); over = edit ? target(e) : null; if (over) over.setAttribute('data-cms-over', ''); }, true);
  document.addEventListener('submit', function (e) { e.preventDefault(); e.stopImmediatePropagation(); }, true);
  document.addEventListener('click', function (e) {
    var ctl = e.target.closest && e.target.closest('button'); if (ctl && !ctl.textContent.trim()) return; // arrows, pause, menu
    var a = e.target.closest && e.target.closest('a[href]');
    if (!edit) { if (a) { e.preventDefault(); var u = new URL(a.href, location.href); if (u.origin === location.origin && u.pathname !== location.pathname) { u.search = location.search; location.href = u.href; } } return; }
    e.preventDefault(); e.stopImmediatePropagation();
    var t = target(e); if (!t) return;
    if (t.tagName === 'IMG') return send({ type: 'pick', img: t.getAttribute('src') });
    var list = []; for (var n = t, i = 0; n && n.tagName !== 'MAIN' && n.tagName !== 'BODY' && i < 7; n = n.parentElement, i++) if (n.textContent.trim() && n.textContent.length < 3000) list.push(n.textContent);
    var sec = t.closest('section,header,footer'), h = sec && sec.querySelector('h1,h2,h3'); if (h) list.push(h.textContent);
    send({ type: 'pick', texts: list });
  }, true);
  var show = function (el) { if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('cms-flash'); setTimeout(function () { el.classList.remove('cms-flash'); }, 1400); };
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.cms) return; var m = e.data;
    if (m.type === 'mode') { edit = m.edit; document.documentElement.classList.toggle('cms-edit', edit); }
    if (m.type === 'scroll') scrollTo(0, m.y);
    if (m.type === 'find') {
      if (m.img) return show(Array.prototype.find.call(document.querySelectorAll('img'), function (i) { return i.getAttribute('src').replace(/-s(\.\w+)$/, '$1') === m.img && i.offsetWidth; }));
      var k = key(m.text); if (k.length < 2) return; var best = null, len = 1e9;
      document.querySelectorAll(TEXT).forEach(function (el) { var x = key(el.textContent); if (x.length < len && x.indexOf(k) >= 0 && el.offsetWidth) { best = el; len = x.length; } }); show(best);
    }
  });
  addEventListener('scroll', function () { send({ type: 'scrolled', y: scrollY }); }, { passive: true });
})();
