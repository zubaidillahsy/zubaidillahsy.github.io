/* Pemuat ASPRI: menghubungkan perangkat, mengambil tampilan dari Apps Script, dan meneruskan panggilan data. */
(function () {
  'use strict';
  var URL_ = window.ASPRI_URL, K = 'aspri_key', H = 'aspri_shell';
  function $(id) { return document.getElementById(id); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function forget() { try { localStorage.removeItem(K); localStorage.removeItem(H); } catch (e) { /* kosong */ } }
  function post(body) {
    return fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), credentials: 'omit', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  // Pengganti google.script.run yang dipakai tampilan ASPRI.
  function run(o) {
    return {
      withSuccessHandler: function (f) { return run({ s: f, f: o.f }); },
      withFailureHandler: function (f) { return run({ s: o.s, f: f }); },
      api: function (action, payload) {
        post({ key: get(K), action: action, payload: payload }).then(function (r) {
          if (r.code === 'PERANGKAT') { forget(); location.reload(); return; }
          if (o.s) o.s(JSON.stringify(r));
        }, function () { if (o.f) o.f(new Error(navigator.onLine ? 'Coba lagi.' : 'Tidak ada internet.')); });
      }
    };
  }
  window.google = { script: { run: run({}) } };

  function show(html) {
    html = html.replace('</head>', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#12294d"><title>ASPRI AI</title><link rel="manifest" href="manifest.webmanifest"></head>');
    document.open(); document.write(html); document.close();
  }
  function msg(t) { $('msg').textContent = t; }
  function pairForm(t) { $('f').hidden = false; $('rt').hidden = true; msg(t || 'Hubungkan perangkat ini sekali saja. Di komputer: Pengaturan → Perangkat → Hubungkan HP.'); }

  function load() {
    var key = get(K), cached = get(H);
    if (!key) return pairForm();
    $('rt').hidden = true; msg('Memuat…');
    // Tampilan tersimpan dipakai langsung; versi baru diambil di belakang untuk pembukaan berikutnya.
    var fresh = post({ key: key, action: 'shell' }).then(function (r) {
      if (r.code === 'PERANGKAT') { forget(); location.reload(); return null; }
      if (!r.ok) throw new Error(r.error);
      try { localStorage.setItem(H, r.data.html); } catch (e) { /* penuh */ }
      return r.data.html;
    });
    if (cached) { fresh.catch(function () {}); show(cached); return; }
    fresh.then(function (html) { if (html) show(html); }).catch(function () { msg(navigator.onLine ? 'Server belum menjawab.' : 'Tidak ada internet.'); $('rt').hidden = false; });
  }
  $('rt').onclick = load;
  $('f').onsubmit = function (e) {
    e.preventDefault();
    $('go').disabled = true; msg('Menghubungkan…');
    post({ pair: $('code').value, name: $('nm').value }).then(function (r) {
      if (!r.ok) throw new Error(r.error);
      localStorage.setItem(K, r.data.key);
      $('f').hidden = true; load();
    }).catch(function (x) { pairForm(x.message); }).finally(function () { $('go').disabled = false; });
  };
  load();
})();
