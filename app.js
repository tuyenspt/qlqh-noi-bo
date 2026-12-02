/* Cổng nội bộ Vụ QLQH — giao diện PWA. Không dùng thư viện ngoài. */
(function () {
  'use strict';

  var CFG = window.APP_CONFIG || {};
  var API_URL = (CFG.API_URL || '').trim();
  var root = document.getElementById('root');

  /* ------------------------------ tiện ích ------------------------------ */
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* đầy bộ nhớ */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  var K = { session: 'qlqh.session', docs: 'qlqh.docs', news: 'qlqh.news', mof: 'qlqh.mof', avatars: 'qlqh.avatars', email: 'qlqh.lastEmail',
    theme: 'qlqh.theme', remember: 'qlqh.remember', pushOn: 'qlqh.pushOn', pushAsk: 'qlqh.pushAsk', pushSync: 'qlqh.pushSync' };
  var VERSION = '1.2';

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function $(sel, el) { return (el || document).querySelector(sel); }

  var ICON = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 13h7M7 16h4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 3-5.5 6.5-5.5s6.5 1.9 6.5 5.5"/><path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14.8c2.2.6 3.5 2.2 3.5 5.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    mega: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14 4l2-2"/><path d="M20 20v-5h-5"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    out: '<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5"/><path d="M16 8l4 4-4 4M20 12H9"/>',
    dl: '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5l8.5 6 8.5-6"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    palette: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    share: '<path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'
  };
  function ic(name, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || '') + '</svg>'; }

  /* ------------------------------ trạng thái ------------------------------ */
  var session = LS.get(K.session, null);
  if (session && (!session.token || session.exp < Date.now())) { session = null; LS.del(K.session); }

  /* Giao diện sáng/tối/tự động */
  function applyTheme() {
    var t = LS.get(K.theme, 'auto');
    var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var m = $('#metaTheme');
    if (m) m.setAttribute('content', (root.querySelector('.auth') || dark) ? '#0c1219' : '#ff5a1f');
  }
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', applyTheme);
  }

  /* Bản sao mã đăng nhập trong IndexedDB để service worker lấy nội dung thông báo */
  function idbOpen() {
    return new Promise(function (ok, no) {
      if (!window.indexedDB) return no();
      var r = indexedDB.open('qlqh', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
  }
  function idbPut(k, v) {
    return idbOpen().then(function (db) {
      return new Promise(function (ok) {
        var t = db.transaction('kv', 'readwrite');
        if (v === null) t.objectStore('kv').delete(k); else t.objectStore('kv').put(v, k);
        t.oncomplete = ok; t.onerror = ok;
      });
    }).catch(function () { });
  }
  function mirrorSession() { idbPut('session', session ? { token: session.token, exp: session.exp } : null); }

  var pendingLink = location.search || '';

  var state = {
    me: session ? session.me : null,
    docs: null, news: null, mof: null,
    avatars: LS.get(K.avatars, {}),
    tab: 'home',
    docSt: '', docQ: '', docWho: '', docPage: 1, openDoc: null,
    newsView: 'qh', newsRange: '24h', newsQ: '', newsStatus: '', newsRegion: '', newsPage: 1,
    loading: false, loadingAt: 0, lastTry: 0, lastSync: 0, docsAt: 0, docsErr: '', offline: false, error: '',
    installEvt: null, anim: true, upd: null
  };
  var DOC_PAGE = 20, NEWS_PAGE = 20;

  function loadCaches() {
    if (!session) return;
    var owner = session.me && session.me.email;
    ['docs', 'news', 'mof'].forEach(function (k) {
      var c = LS.get(K[k], null);
      if (c && (k === 'news' || k === 'mof' || c.owner === owner)) state[k] = c.data;
      if (c && c.at && c.at > state.lastSync) state.lastSync = c.at;
      if (k === 'docs' && c && c.at && c.owner === owner) state.docsAt = c.at;
    });
  }
  function saveCache(k, data) { LS.set(K[k], { owner: state.me && state.me.email, at: Date.now(), data: data }); }
  function clearAll() { [K.session, K.docs, K.news, K.mof, K.avatars].forEach(LS.del); }

  /* ------------------------------ gọi API ------------------------------ */
  function api(action, payload, tokenOverride) {
    if (!API_URL) return Promise.reject({ code: 'config', message: 'Chưa cấu hình API_URL trong config.js.' });
    var body = Object.assign({ action: action }, payload || {});
    if (tokenOverride) body.token = tokenOverride;
    else if (session && action !== 'requestCode' && action !== 'verifyCode') body.token = session.token;
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 40000) : null;
    return fetch(API_URL, {
      method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (timer) clearTimeout(timer);
      if (!j || j.ok === false) {
        var e = { code: (j && j.error) || 'server_error', message: (j && j.message) || 'Không kết nối được máy chủ.' };
        if (e.code === 'unauthorized' && session && !tokenOverride) { doLogout(true); }
        throw e;
      }
      if (j.renewed && session && !tokenOverride) {          // phiên "ghi nhớ" được gia hạn tự động
        session.token = j.renewed.token; session.exp = j.renewed.exp; LS.set(K.session, session); mirrorSession();
        delete j.renewed;
      }
      return j;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw { code: 'network', message: 'Không có kết nối mạng hoặc máy chủ không phản hồi.', cause: err };
    });
  }

  /* ------------------------------ ảnh đại diện ------------------------------ */
  var PALETTE = ['#5b6ee1', '#e8743b', '#2f9e8f', '#a14fc4', '#d6477d', '#3b8ed0', '#7a8a2f', '#c27a1b'];
  function initials(name) {
    var p = String(name || '?').trim().split(/\s+/);
    return (p.length > 1 ? p[p.length - 2].charAt(0) + p[p.length - 1].charAt(0) : p[0].charAt(0)).toUpperCase();
  }
  function av(name, size, srcOverride) {
    var src = srcOverride || state.avatars[slug(name)];
    var cls = 'av s' + size;
    if (src) return '<img class="' + cls + '" src="' + esc(src) + '" alt="' + esc(name) + '" width="' + size + '" height="' + size + '">';
    var c = PALETTE[Math.abs(hash(name)) % PALETTE.length];
    return '<span class="' + cls + '" style="background:' + c + '" role="img" aria-label="' + esc(name) + '">' + esc(initials(name)) + '</span>';
  }
  function hash(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
  function mergeAvatars(map) {
    var added = false;
    Object.keys(map || {}).forEach(function (k) { state.avatars[k] = map[k]; added = true; });
    if (added) LS.set(K.avatars, state.avatars);
  }

  /* ------------------------------ định dạng thời gian ------------------------------ */
  function greeting() {
    var h = new Date().getHours();
    return h < 11 ? 'Chào buổi sáng,' : h < 14 ? 'Chào buổi trưa,' : h < 18 ? 'Chào buổi chiều,' : 'Chào buổi tối,';
  }
  var DOW = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  function dateLine(d) { return DOW[d.getDay()] + ' · ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function ago(iso) {
    var t = Date.parse(iso); if (!t) return '';
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'vừa xong';
    if (m < 60) return m + ' phút trước';
    if (m < 1440) return Math.floor(m / 60) + ' giờ trước';
    if (m < 43200) return Math.floor(m / 1440) + ' ngày trước';
    var d = new Date(t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function ago(ts) {
    var m = Math.floor((Date.now() - ts) / 60000);
    return m < 1 ? 'vừa xong' : m < 60 ? m + ' phút trước' : Math.floor(m / 60) + ' giờ trước';
  }
  function syncText() {
    var t = state.docsAt;
    if (!t) return state.loading ? 'Đang tải dữ liệu…' : 'Chưa đồng bộ';
    if (state.loading) return 'Đang cập nhật… (bản hiện có lúc ' + hm(t) + ')';
    if (state.docsErr) return 'Chưa tải được dữ liệu mới, đang hiển thị bản lúc ' + hm(t) + ' (' + ago(t) + ')';
    return 'Cập nhật lúc ' + hm(t) + ' · ' + ago(t);
  }
  function syncLine(cls) { return '<div class="syncline' + (cls ? ' ' + cls : '') + (state.docsErr ? ' bad' : '') + '" id="syncLine">' + esc(syncText()) + '</div>'; }
  function updateSyncLine() {
    var el = document.getElementById('syncLine'); if (!el) return;
    el.textContent = syncText(); el.classList.toggle('bad', !!state.docsErr);
  }
  function hm(ts) { var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1); }

  /* ------------------------------ thông báo nhỏ ------------------------------ */
  var toastTimer;
  function toast(msg) {
    var el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2600);
  }

  /* ============================== ĐĂNG NHẬP ============================== */
  var login = { step: 'email', email: LS.get(K.email, ''), remember: LS.get(K.remember, true) !== false, code: '', busy: false, err: '', info: '', cool: 0 };
  var coolTimer;

  /* Nền động: các hạt quay quanh một tâm (vẽ bằng canvas, tự dừng khi vào ứng dụng) */
  var bg = { raf: 0, cv: null, parts: [], w: 0, h: 0, dpr: 1, onResize: null };
  function stopAuthBg() {
    if (bg.raf) cancelAnimationFrame(bg.raf);
    bg.raf = 0; bg.cv = null;
    if (bg.onResize) { window.removeEventListener('resize', bg.onResize); bg.onResize = null; }
  }
  function startAuthBg(cv) {
    stopAuthBg();
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'); if (!ctx) return;
    bg.cv = cv;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function size() {
      bg.dpr = Math.min(window.devicePixelRatio || 1, 2);
      bg.w = cv.clientWidth; bg.h = cv.clientHeight;
      cv.width = Math.round(bg.w * bg.dpr); cv.height = Math.round(bg.h * bg.dpr);
      var n = Math.round(Math.min(220, Math.max(90, bg.w * bg.h / 6500)));
      bg.parts = [];
      for (var i = 0; i < n; i++) bg.parts.push({ a: Math.random() * 6.2832, r: Math.pow(Math.random(), 0.7), s: 0.35 + Math.random() * 0.9, w: 0.6 + Math.random() * 1.5, o: 0.25 + Math.random() * 0.6, hot: Math.random() < 0.28 });
    }
    function draw(t) {
      ctx.setTransform(bg.dpr, 0, 0, bg.dpr, 0, 0);
      ctx.clearRect(0, 0, bg.w, bg.h);
      var R = Math.max(bg.w, bg.h) * 0.62, cx = bg.w * (bg.w > 899 ? 0.3 : 0.5), cy = bg.h * 0.42, sec = t / 1000;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.35); ctx.scale(1, 0.42);
      ctx.lineCap = 'round';
      for (var i = 0; i < bg.parts.length; i++) {
        var p = bg.parts[i], rad = 40 + p.r * R;
        var ang = p.a + sec * p.s * 0.9 * (120 / (rad + 120));
        var alpha = p.o * Math.max(0, 1 - rad / (R + 40)) * 0.95;
        ctx.strokeStyle = (p.hot ? 'rgba(255,122,52,' : 'rgba(168,198,235,') + alpha.toFixed(3) + ')';
        ctx.lineWidth = p.w;
        ctx.beginPath(); ctx.arc(0, 0, rad, ang - 0.32 - p.r * 0.2, ang); ctx.stroke();
      }
      ctx.restore();
    }
    function frame(t) { draw(t); bg.raf = requestAnimationFrame(frame); }
    size();
    bg.onResize = function () { size(); if (reduce) draw(0); };
    window.addEventListener('resize', bg.onResize);
    if (reduce) draw(2000); else bg.raf = requestAnimationFrame(frame);
  }

  function authCardHtml() {
    var codeStep = login.step === 'code';
    var rem = '<label class="chk"><input type="checkbox" id="rem"' + (login.remember ? ' checked' : '') + '><span class="box">' + ic('check') + '</span>Ghi nhớ đăng nhập</label>';
    return '<h3>Đăng nhập</h3>' +
      '<p class="sub2">' + (codeStep ? 'Nhập mã 6 số vừa gửi tới <b>' + esc(login.email) + '</b>' : 'Dùng email công tác đã đăng ký trong danh sách Vụ. Mã xác nhận sẽ được gửi qua email.') + '</p>' +
      (!API_URL ? '<div class="banner err">Chưa cấu hình <b>API_URL</b> trong tệp config.js. Xem hướng dẫn triển khai.</div>' : '') +
      '<form id="lf" autocomplete="on" novalidate>' +
      (codeStep
        ? '<label class="lbl" for="code">MÃ XÁC NHẬN</label><div class="ipt">' + ic('key') + '<input class="code" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" value="' + esc(login.code) + '" aria-label="Mã xác nhận"></div>'
        : '<label class="lbl" for="email">EMAIL CÔNG TÁC</label><div class="ipt">' + ic('mail') + '<input id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="ten@email.com" value="' + esc(login.email) + '" aria-label="Email"></div>') +
      '<div class="err" role="alert">' + esc(login.err) + '</div>' +
      (login.info ? '<div class="ok-msg" style="margin:10px 2px 0;font-size:13px">' + esc(login.info) + '</div>' : '') +
      '<div class="row-opt">' + rem +
      (codeStep ? '<button type="button" class="lnk" id="resend"' + (login.cool > 0 ? ' disabled' : '') + '>' + (login.cool > 0 ? 'Gửi lại sau ' + login.cool + 's' : 'Gửi lại mã') + '</button>' : '') + '</div>' +
      '<button class="pill-btn" type="submit"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '<span class="spin"></span>' : '') + '<span>' + (codeStep ? 'Đăng nhập' : 'Gửi mã xác nhận') + '</span>' + (login.busy ? '' : ic('arrow')) + '</button>' +
      '</form>' +
      (codeStep ? '<p class="auth-foot"><button class="lnk" id="back" type="button">← Đổi email</button></p>' : '<p class="auth-foot">Chỉ các email trong danh sách Vụ mới đăng nhập được.<br>Đăng nhập một lần, nhớ trên thiết bị này trong 30 ngày.</p>');
  }

  function renderLogin() {
    document.documentElement.classList.add('auth-on');
    var card = $('#authCard');
    if (!card || !root.querySelector('.auth')) {
      root.innerHTML =
        '<div class="auth"><canvas class="auth-bg" id="bg" aria-hidden="true"></canvas><div class="auth-in">' +
        '<div class="auth-brand rise"><img src="logo-256.png" width="52" height="52" alt="Bộ Tài chính"><div><b>Vụ Quản lý quy hoạch</b><small>BỘ TÀI CHÍNH</small></div></div>' +
        '<div class="auth-hero rise" style="--d:.08s"><h2>Cổng nội bộ <em>Vụ QLQH</em></h2>' +
        '<p>Theo dõi văn bản, tin quy hoạch và tin Bộ Tài chính ngay trên điện thoại.</p>' +
        '<ul class="feat">' +
        ['Văn bản quá hạn, đến hạn, chờ xử lý theo từng chuyên viên', 'Tin quy hoạch cập nhật hằng ngày', 'Thông báo nhắc việc gửi thẳng tới điện thoại', 'Đăng nhập một lần, nhớ trong 30 ngày'].map(function (t) {
          return '<li><span class="tk">' + ic('check') + '</span>' + t + '</li>';
        }).join('') + '</ul></div>' +
        '<div class="auth-card rise" style="--d:.16s" id="authCard"></div>' +
        (isStandalone() ? '' : '<div class="auth-install rise" style="--d:.2s"><button class="ghost-pill" type="button" id="instBtn">' + ic('phone') + '<span>Cài ứng dụng lên điện thoại<small>Android và iPhone</small></span></button></div>') +
        '<div class="auth-pow rise" style="--d:.24s">Vụ Quản lý quy hoạch · Bộ Tài chính</div>' +
        '</div></div>';
      card = $('#authCard');
      var ib = $('#instBtn'); if (ib) ib.addEventListener('click', function () { installModal(defaultOS()); });
      startAuthBg($('#bg'));
    }
    card.innerHTML = authCardHtml();
    applyTheme();
    bindLogin();
  }
  function bindLogin() {
    var codeStep = login.step === 'code';
    $('#lf').addEventListener('submit', function (e) { e.preventDefault(); codeStep ? submitCode() : submitEmail(); });
    $('#rem').addEventListener('change', function (e) { login.remember = e.target.checked; LS.set(K.remember, login.remember); });
    if (codeStep) {
      $('#back').addEventListener('click', function () { login.step = 'email'; login.err = ''; login.info = ''; login.code = ''; renderLogin(); });
      $('#resend').addEventListener('click', function () { sendCode(true); });
      var c = $('#code');
      if (!login.busy) c.focus();
      c.addEventListener('input', function () { c.value = c.value.replace(/\D/g, '').slice(0, 6); login.code = c.value; if (c.value.length === 6) submitCode(); });
    } else if (!login.email && !login.busy) { $('#email').focus(); }
  }

  function sendCode(resend) {
    login.err = ''; login.info = '';
    var email = $('#email') ? $('#email').value.trim().toLowerCase() : login.email;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { login.err = 'Vui lòng nhập email hợp lệ.'; login.email = email; renderLogin(); return; }
    login.email = email; LS.set(K.email, email); login.busy = true; renderLogin();
    api('requestCode', { email: email }).then(function () {
      login.busy = false; login.step = 'code'; login.code = ''; login.info = resend ? 'Đã gửi lại mã.' : '';
      startCool(60); renderLogin();
    }).catch(function (e) { login.busy = false; login.err = e.message; renderLogin(); });
  }
  function submitEmail() { sendCode(false); }
  function startCool(s) {
    login.cool = s; clearInterval(coolTimer);
    coolTimer = setInterval(function () {
      login.cool--; var r = $('#resend');
      if (login.cool <= 0) { clearInterval(coolTimer); if (r) { r.disabled = false; r.textContent = 'Gửi lại mã'; } }
      else if (r) { r.textContent = 'Gửi lại sau ' + login.cool + 's'; }
    }, 1000);
  }
  function submitCode() {
    var code = ($('#code').value || '').replace(/\D/g, '');
    if (login.busy) return;
    if (code.length !== 6) { login.err = 'Mã gồm 6 chữ số.'; login.code = code; renderLogin(); return; }
    login.err = ''; login.code = code; login.busy = true; renderLogin();
    api('verifyCode', { email: login.email, code: code, remember: login.remember }).then(function (r) {
      session = { token: r.token, exp: r.exp, me: r.me, remember: login.remember };
      LS.set(K.session, session); mirrorSession();
      state.me = r.me; state.docs = state.news = state.mof = null;
      [K.docs, K.news, K.mof].forEach(LS.del);
      if (r.me.avatar) { state.avatars[r.me.key] = r.me.avatar; LS.set(K.avatars, state.avatars); }
      login.busy = false; login.step = 'email'; login.code = '';
      startApp();
    }).catch(function (e) { login.busy = false; login.code = ''; login.err = e.message; renderLogin(); });
  }

  function doLogout(silent) {
    var tok = session && session.token;
    pushLocalOff(!silent && tok);
    LS.set(K.pushOn, false);
    clearAll(); session = null; mirrorSession();
    state.me = null; state.docs = state.news = state.mof = null; state.avatars = {};
    login.step = 'email'; login.code = ''; login.busy = false; login.err = silent ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.' : ''; login.info = '';
    closeSheet(); root.innerHTML = ''; renderLogin();
  }

  /* ============================== KHUNG ỨNG DỤNG ============================== */
  function startApp() {
    stopAuthBg();
    document.documentElement.classList.remove('auth-on');
    loadCaches();
    state.tab = 'home'; state.anim = true;
    applyLink(pendingLink); pendingLink = '';
    mirrorSession();
    renderShell();
    applyTheme();
    refreshAll(false);
    refreshPushState().then(function () { syncPush(false); });
  }

  /* Mở đúng mục từ biểu tượng nhanh hoặc khi bấm thông báo: ?tab=docs&st=qua_han  |  ?tab=news&r=24h */
  function applyLink(search) {
    if (!search) return;
    var q = {};
    String(search).replace(/^\?/, '').split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) q[a[0]] = decodeURIComponent(a[1] || ''); });
    var tab = ['home', 'docs', 'news', 'me'].indexOf(q.tab) !== -1 ? q.tab : '';
    if (!tab) return;
    state.tab = tab;
    if (tab === 'docs') {
      if (CAT.some(function (c) { return c.k === q.st; })) state.docSt = q.st;
      state.docQ = ''; state.docWho = ''; state.docPage = 1;
    }
    if (tab === 'news') {
      if (['24h', '7d', 'all'].indexOf(q.r) !== -1) state.newsRange = q.r;
      state.newsView = 'qh'; state.newsPage = 1;
    }
    try { history.replaceState(null, '', location.pathname); } catch (e) { }
  }

  function renderShell() {
    root.innerHTML =
      '<div class="shell">' +
      '<div class="ticker"><div class="ticker-in" id="ticker"></div></div>' +
      '<div id="page" class="page"></div>' +
      '<div class="nav"><div class="nav-in">' +
      navBtn('home', 'home', 'Trang chủ') + navBtn('docs', 'file', 'Văn bản') +
      '<button class="fab" data-act="quick" aria-label="Thao tác nhanh">' + ic('plus') + '</button>' +
      navBtn('news', 'news', 'Tin tức') + navBtn('me', 'user', 'Hồ sơ') +
      '</div></div>' +
      '<div class="scrim" id="scrim" data-act="closeSheet"></div><div class="sheet" id="sheet" role="dialog" aria-modal="true"></div>' +
      '<div class="ptr" id="ptr" aria-hidden="true">' + ic('refresh') + '</div>' +
      '</div>';
    renderTicker(); renderPage(); syncNav();
  }
  function navBtn(tab, icon, label) { return '<button class="t" data-tab="' + tab + '" aria-label="' + label + '">' + ic(icon) + '<span>' + label + '</span></button>'; }
  function syncNav() {
    document.querySelectorAll('.nav .t').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === state.tab); });
  }
  function go(tab, opts) {
    state.tab = tab;
    if (opts) Object.assign(state, opts);
    state.anim = true;
    renderPage(); syncNav(); window.scrollTo(0, 0);
  }

  function renderTicker() {
    var el = $('#ticker'); if (!el) return;
    var items = (state.mof && state.mof.items) || [];
    var inner = items.length
      ? items.slice(0, 10).map(function (n) { return '<span>' + esc(n.title) + '</span>'; }).join('')
      : '<span>Đang cập nhật tin từ mof.gov.vn…</span>';
    var dur = Math.max(30, Math.min(140, inner.length / 14));
    el.innerHTML = '<div class="ticker-tag" data-act="mofSheet" role="button" tabindex="0">' + ic('mega') + 'Tin nội bộ</div>' +
      '<div class="ticker-track" data-act="mofSheet"><div class="ticker-move" style="--dur:' + dur + 's">' + inner + inner + '</div></div>';
  }

  function renderPage() {
    var p = $('#page'); if (!p) return;
    var banner = '';
    if (state.offline) banner = '<div class="banner">Đang xem dữ liệu đã lưu' + (state.lastSync ? ' lúc ' + hm(state.lastSync) : '') + '. Kết nối mạng để cập nhật.</div>';
    else if (state.error) banner = '<div class="banner err">' + esc(state.error) + '</div>';
    var html = state.tab === 'home' ? pageHome() : state.tab === 'docs' ? pageDocs() : state.tab === 'news' ? pageNews() : pageMe();
    p.innerHTML = banner + html;
    if (state.tab === 'docs') renderDocList();
    if (state.tab === 'news') renderNewsList();
    if (state.tab === 'me' && !push.checked) refreshPushState();
    if (state.anim) { state.anim = false; countUp(p); }
  }

  /* Số trên trang chủ chạy từ 0 đến giá trị thật */
  function countUp(box) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var els = box.querySelectorAll('[data-n]'); if (!els.length) return;
    var t0 = performance.now(), dur = 750;
    function tick(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      for (var i = 0; i < els.length; i++) {
        var n = +els[i].getAttribute('data-n');
        els[i].textContent = Math.round(n * e) + (els[i].getAttribute('data-suf') || '');
      }
      if (k < 1) requestAnimationFrame(tick);
    }
    for (var i = 0; i < els.length; i++) els[i].textContent = '0' + (els[i].getAttribute('data-suf') || '');
    requestAnimationFrame(tick);
  }

  /* ============================== TRANG CHỦ ============================== */
  var CAT = [
    { k: 'qua_han', cls: 'qua', label: 'Quá hạn xử lý' },
    { k: 'den_han', cls: 'den', label: 'Đến hạn xử lý' },
    { k: 'cho_xu_ly', cls: 'cho', label: 'Chờ xử lý' },
    { k: 'tra_loi_muon', cls: 'muon', label: 'Trả lời muộn' }
  ];
  function catOf(k) { return CAT.filter(function (c) { return c.k === k; })[0]; }

  function pageHome() {
    var me = state.me || {};
    var now = new Date();
    var d = state.docs, c = d && d.counts;
    var hero =
      '<section class="hero"><div class="hero-grid"><div>' +
      '<div class="kick"><img class="mini-logo" src="logo-256.png" alt="" width="26" height="26">Cổng nội bộ QLQH</div>' +
      '<h1>' + greeting() + '<em>' + esc(me.name || '') + '</em></h1>' +
      '<div class="glass" style="margin-top:12px"><div class="clock" id="clock">' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + '</div><div class="clock-sub">' + dateLine(now) + '</div></div>' +
      '</div>' +
      '<div class="badge">' + av(me.name, 72, me.avatar) + '<b>' + esc(me.name || '') + '</b><small>' + esc(me.title || '') + (me.groupLabel ? '<br>' + esc(me.groupLabel) : '') + '</small></div>' +
      '</div>' +
      '<div class="scope">' + ic('shield') + '<span>' + esc(me.scope ? me.scope.label + (me.scope.type === 'group' ? ' (' + me.scope.members + ' chuyên viên)' : '') : '') + '</span></div>' +
      '</section>';

    var stats = '';
    if (!d) stats = '<div class="skeleton"></div><div class="skeleton"></div>';
    else {
      stats = '<div class="stats">' + CAT.map(function (cat) {
        return '<button class="stat ' + cat.cls + '" data-act="goDocs" data-st="' + cat.k + '"><div class="n" data-n="' + (c[cat.k] || 0) + '">' + (c[cat.k] || 0) + '</div><div class="l">' + cat.label + '</div></button>';
      }).join('') + '</div>' +
        '<div class="kpi"><div><b data-n="' + c.tong + '">' + c.tong + '</b><span>Tổng văn bản</span></div><div><b data-n="' + (c.hoan_thanh + c.tra_loi_muon) + '">' + (c.hoan_thanh + c.tra_loi_muon) + '</b><span>Đã hoàn thành</span></div><div>' + (c.tyLeDungHan === null ? '<b>—</b>' : '<b data-n="' + c.tyLeDungHan + '" data-suf="%">' + c.tyLeDungHan + '%</b>') + '<span>Đúng hạn</span></div></div>';
    }
    var head = '<div class="section-t"><h2>Văn bản tính đến ' + esc(d ? d.asOf : '…') + '</h2><button data-act="refresh">Làm mới</button></div>' + syncLine();

    var team = '';
    if (d && d.members && d.members.length) {
      team = '<div class="section-t"><h2>Kết quả cả nhóm</h2></div><div class="card" style="padding:8px 16px">' + d.members.map(function (m) {
        var k = m.counts;
        return '<button class="mem" data-act="goMember" data-name="' + esc(m.name) + '">' + av(m.name, 40) +
          '<div class="sp"><div class="nm">' + esc(m.name) + '</div><div class="tt">' + esc(m.title) + ' · ' + k.tong + ' văn bản</div>' +
          '<div class="pills">' + pill('qua', k.qua_han) + pill('den', k.den_han) + pill('cho', k.cho_xu_ly) + pill('muon', k.tra_loi_muon) + '</div></div></button>';
      }).join('') + '</div>';
    }

    var newest = (state.news && state.news.items || []).slice(0, 3);
    var newsBlock = newest.length
      ? '<div class="section-t"><h2>Tin quy hoạch mới</h2><button data-act="goNews">Xem tất cả</button></div>' + newest.map(newsCard).join('')
      : '';

    var quick = '<div class="section-t"><h2>Truy cập nhanh</h2></div><div class="grid3">' +
      tile('file', 'Văn bản', 'goDocs') + tile('news', 'Tin quy hoạch', 'goNews') + tile('mega', 'Tin Bộ TC', 'mofSheet') +
      tile('alert', 'Quá hạn', 'goOverdue') + tile('clock', 'Tin 24 giờ', 'goNews24') + tile('user', 'Hồ sơ', 'goMe') + '</div>';

    return hero + installRow() + pushAsk() + head + stats + team + newsBlock + quick;
  }
  function pill(cls, n) { return '<span class="pill ' + cls + (n ? '' : ' zero') + '" title="' + catOf({ qua: 'qua_han', den: 'den_han', cho: 'cho_xu_ly', muon: 'tra_loi_muon' }[cls]).label + '">' + n + '</span>'; }
  function tile(icon, label, act) { return '<button class="tile" data-act="' + act + '"><span class="ic">' + ic(icon) + '</span>' + label + '</button>'; }

  /* ============================== VĂN BẢN ============================== */
  function pageDocs() {
    var d = state.docs;
    var me = state.me || {};
    if (!d) return '<p class="eyebrow">Theo dõi xử lý</p><h2 class="h-grad"><b>Văn bản</b></h2><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    if (!state.docSt) state.docSt = (CAT.filter(function (c) { return d.counts[c.k] > 0; })[0] || CAT[0]).k;
    var who = '';
    if (d.members && d.members.length) {
      who = '<select class="inp" id="docWho" aria-label="Chủ trì"><option value="">Cả nhóm</option>' + d.members.map(function (m) {
        return '<option value="' + esc(m.name) + '"' + (state.docWho === m.name ? ' selected' : '') + '>' + esc(m.name) + '</option>';
      }).join('') + '</select>';
    }
    return '<p class="eyebrow">' + esc(me.scope ? me.scope.label : 'Theo dõi xử lý') + '</p><h2 class="h-grad"><b>Văn bản</b></h2>' +
      '<p class="sub">Tính đến ' + esc(d.asOf) + ' · sheet ' + esc((d.sheets || []).join(', ')) + '</p>' + syncLine('c') +
      '<div class="tabs" id="docTabs">' + docTabs() + '</div>' +
      '<div class="field"><input class="inp" id="docQ" type="search" placeholder="Tìm số ký hiệu, nơi gửi, trích yếu…" value="' + esc(state.docQ) + '" aria-label="Tìm văn bản">' + (who ? '' : '') + '</div>' +
      (who ? '<div class="field">' + who + '</div>' : '') +
      '<div id="docList"></div>';
  }
  function docTabs() {
    var c = state.docs.counts;
    return CAT.map(function (cat) {
      return '<button class="tab ' + cat.cls + (state.docSt === cat.k ? ' on' : '') + '" data-act="docSt" data-st="' + cat.k + '">' + cat.label + '<span class="ct">' + (c[cat.k] || 0) + '</span></button>';
    }).join('');
  }
  function docMatches(it) {
    if (it.st !== state.docSt) return false;
    if (state.docWho && norm(it.chuTri).indexOf(norm(state.docWho)) === -1) return false;
    var q = norm(state.docQ);
    if (q && norm([it.soKyHieu, it.noiGui, it.trichYeu, it.chuTri, it.vbHT].join(' ')).indexOf(q) === -1) return false;
    return true;
  }
  function renderDocList() {
    var box = $('#docList'); if (!box || !state.docs) return;
    var tabs = $('#docTabs'); if (tabs) { tabs.innerHTML = docTabs(); var on = tabs.querySelector('.on'); if (on) tabs.scrollLeft = Math.max(0, on.getBoundingClientRect().left - tabs.getBoundingClientRect().left + tabs.scrollLeft - 16); }
    var list = state.docs.items.filter(docMatches);
    var shown = list.slice(0, state.docPage * DOC_PAGE);
    if (!list.length) {
      box.innerHTML = '<div class="empty">' + ic('file') + '<p>' + (state.docQ || state.docWho ? 'Không có văn bản phù hợp bộ lọc.' : 'Không có văn bản nào thuộc mục này.') + '</p></div>';
      return;
    }
    box.innerHTML = shown.map(docCard).join('') +
      (list.length > shown.length ? '<button class="btn ghost block" data-act="moreDocs">Xem thêm (' + (list.length - shown.length) + ')</button>' : '');
  }
  function docCard(it) {
    var cat = catOf(it.st), open = state.openDoc === it.id;
    var status = it.st === 'qua_han' ? 'Quá hạn ' + Math.abs(it.conLai || 0) + ' ngày'
      : it.st === 'den_han' ? 'Đến hạn hôm nay'
      : it.st === 'tra_loi_muon' ? 'Muộn ' + it.soNgayCham + ' ngày' : 'Chờ xử lý';
    var dueTxt = it.han ? 'Hạn ' + it.han : 'Chưa có hạn';
    if (it.st === 'cho_xu_ly' && it.conLai !== null && it.conLai !== undefined) dueTxt += ' · còn ' + it.conLai + ' ngày';
    var late = it.st === 'tra_loi_muon';
    return '<article class="doc ' + cat.cls + (open ? ' open' : '') + '" data-act="toggleDoc" data-id="' + esc(it.id) + '">' +
      '<div class="doc-top"><span class="tag">' + esc(status) + '</span><span class="tag soft">' + esc(dueTxt) + '</span>' +
      (it.capTrinh ? '<span class="tag soft">' + esc(it.capTrinh) + '</span>' : '') + '</div>' +
      '<div class="doc-from">' + esc(it.noiGui || 'Chưa rõ nơi gửi') + '</div>' +
      '<div class="doc-title">' + esc(it.trichYeu) + '</div>' +
      '<div class="meta">' +
      '<div><span class="k">Ngày đến</span>' + esc(it.ngayDen || '—') + '</div>' +
      '<div><span class="k">Chủ trì</span><div class="who">' + (it.chuTri ? av(it.chuTri, 28) + esc(it.chuTri) : '—') + '</div></div>' +
      '</div>' +
      (it.cu ? '<div class="doc-act"><button class="btn sm" data-act="docUpdate" data-id="' + esc(it.id) + '">' + ic('edit') + 'Cập nhật hoàn thành</button></div>' : '') +
      '<div class="more">' +
      (it.soKyHieu ? '<p><span class="k">Số ký hiệu</span>' + esc(it.soKyHieu) + '</p>' : '') +
      (it.ngayVB ? '<p><span class="k">Ngày văn bản</span>' + esc(it.ngayVB) + '</p>' : '') +
      '<p><span class="k">Lãnh đạo xử lý</span><span class="who">' + (it.lanhDao ? av(it.lanhDao, 28) + esc(it.lanhDao) : '—') + '</span></p>' +
      (late || it.vbHT ? '<p><span class="k">Văn bản hoàn thành</span>' + esc(it.vbHT || '—') + '</p>' : '') +
      (late ? '<p><span class="k">Ngày hoàn thành</span>' + esc(it.ngayHT || '—') + ' · <span class="due">chậm ' + it.soNgayCham + ' ngày</span></p>' : '') +
      (it.ketQua ? '<p><span class="k">Kết quả</span>' + esc(it.ketQua) + '</p>' : '') +
      (it.giaiTrinh ? '<p><span class="k">Giải trình</span>' + esc(it.giaiTrinh) + '</p>' : '') +
      '</div></article>';
  }

  /* ============================== TIN TỨC ============================== */
  function pageNews() {
    var seg = '<div class="seg"><button data-act="newsView" data-v="qh" class="' + (state.newsView === 'qh' ? 'on' : '') + '">Tin quy hoạch</button>' +
      '<button data-act="newsView" data-v="mof" class="' + (state.newsView === 'mof' ? 'on' : '') + '">Tin Bộ Tài chính</button></div>';
    var head = '<p class="eyebrow">Cập nhật hằng ngày</p><h2 class="h-grad"><b>' + (state.newsView === 'qh' ? 'Tin quy hoạch' : 'Tin nội bộ') + '</b></h2>';
    if (state.newsView === 'mof') return head + seg + '<div class="card" id="mofBox">' + mofListHtml() + '</div>' + mofNote();
    var n = state.news;
    if (!n) return head + seg + '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    var st = n.stats || {};
    var statuses = uniq(n.items.map(function (x) { return x.tinhTrang; }));
    var regions = uniq(n.items.map(function (x) { return x.diaBan; }));
    return head + seg +
      '<div class="stat-row"><div><b>' + st.total + '</b><span>Tin đã thu thập</span></div><div><b>' + st.approved + '</b><span>Đã phê duyệt</span></div><div><b>' + st.warning + '</b><span>Điều chỉnh / cảnh báo</span></div><div><b>' + st.regions + '</b><span>Địa bàn</span></div></div>' +
      '<div class="tabs">' + [['24h', '24 giờ qua'], ['7d', '7 ngày'], ['all', 'Tất cả']].map(function (r) {
        return '<button class="tab' + (state.newsRange === r[0] ? ' on' : '') + '" data-act="newsRange" data-r="' + r[0] + '">' + r[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="field"><input class="inp" id="newsQ" type="search" placeholder="Tìm tiêu đề, địa bàn…" value="' + esc(state.newsQ) + '" aria-label="Tìm tin"></div>' +
      '<div class="field"><select class="inp" id="newsStatus" aria-label="Tình trạng"><option value="">Mọi tình trạng</option>' + statuses.map(function (s) { return '<option' + (state.newsStatus === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' +
      '<select class="inp" id="newsRegion" aria-label="Địa bàn"><option value="">Mọi địa bàn</option>' + regions.map(function (s) { return '<option' + (state.newsRegion === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div id="newsList"></div>';
  }
  function uniq(a) { var m = {}; a.forEach(function (x) { if (x) m[x] = 1; }); return Object.keys(m).sort(); }
  function isoShift(iso, days) { var p = iso.split('-'); var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + days)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function newsFiltered() {
    var n = state.news; if (!n) return [];
    var today = n.asOfIso || new Date().toISOString().slice(0, 10);
    var from = state.newsRange === '24h' ? isoShift(today, -1) : state.newsRange === '7d' ? isoShift(today, -6) : '';
    var q = norm(state.newsQ);
    return n.items.filter(function (x) {
      if (from && (x.ngayIso || '') < from) return false;
      if (state.newsStatus && x.tinhTrang !== state.newsStatus) return false;
      if (state.newsRegion && x.diaBan !== state.newsRegion) return false;
      if (q && norm([x.tieuDe, x.diaBan, x.nguon, x.loai, x.tomTat].join(' ')).indexOf(q) === -1) return false;
      return true;
    });
  }
  function renderNewsList() {
    var box = $('#newsList'); if (!box) return;
    var list = newsFiltered(), shown = list.slice(0, state.newsPage * NEWS_PAGE);
    if (!list.length) {
      box.innerHTML = '<div class="empty">' + ic('news') + '<p>Không có tin trong phạm vi đã chọn.</p>' + (state.newsRange !== 'all' ? '<button class="btn ghost" data-act="newsRange" data-r="all">Xem tất cả tin</button>' : '') + '</div>';
      return;
    }
    box.innerHTML = '<p class="note" style="margin-top:0">' + list.length + ' tin</p>' + shown.map(function (x, i) { return newsCard(x, i); }).join('') +
      (list.length > shown.length ? '<button class="btn ghost block" data-act="moreNews">Xem thêm (' + (list.length - shown.length) + ')</button>' : '');
  }
  function newsCard(x, i) {
    var t = norm(x.tinhTrang);
    var cls = t.indexOf('phe duyet') !== -1 ? 'ok' : (t.indexOf('dieu chinh') !== -1 || t.indexOf('huy') !== -1 || t.indexOf('tam dung') !== -1) ? 'warn' : (i % 2 ? 'alt' : '');
    var imp = x.tacDong ? '<span class="imp ' + (norm(x.tacDong) === 'rat cao' ? 'r' : norm(x.tacDong) === 'cao' ? 'c' : '') + '">Tác động: ' + esc(x.tacDong) + '</span>' : '';
    var summary = x.tomTat && norm(x.tomTat).indexOf(norm(x.tieuDe).slice(0, 40)) !== 0 ? '<p>' + esc(x.tomTat) + '</p>' : '';
    var url = safeUrl(x.link);
    return '<article class="news ' + cls + '"><div class="row"><span class="st">[' + esc(x.tinhTrang || 'Tin mới') + ']</span><span class="sp"></span>' + imp + '</div>' +
      '<h4>' + esc(x.tieuDe) + '</h4>' +
      '<div class="m"><b>Cơ quan:</b> ' + esc(x.nguon) + (x.capTham ? ' (' + esc(x.capTham) + ')' : '') + ' • <b>Địa bàn:</b> <i>' + esc(x.diaBan) + '</i> • ' + esc(x.ngay) + '</div>' +
      '<div class="cl"><b>Phân loại:</b> ' + esc(x.capDo) + (x.loai ? ' → <i>' + esc(x.loai) + '</i>' : '') + '</div>' + summary +
      (url ? '<a class="go" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Xem chi tiết văn bản / bài viết →</a>' : '') + '</article>';
  }
  function mofListHtml() {
    var m = state.mof;
    if (!m) return '<div class="skeleton"></div><div class="skeleton"></div>';
    if (!m.items || !m.items.length) return '<div class="empty">' + ic('mega') + '<p>Chưa lấy được tin từ mof.gov.vn.</p></div>';
    return m.items.map(function (n) {
      var u = safeUrl(n.url);
      return '<a class="mof-item" ' + (u ? 'href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"' : '') + '><b>' + esc(n.title) + '</b><small>' + esc(n.category ? n.category + ' · ' : '') + esc(ago(n.time)) + '</small></a>';
    }).join('');
  }
  function mofNote() {
    var m = state.mof; if (!m) return '';
    var direct = m.source === 'mof.gov.vn';
    return '<p class="note">Nguồn: ' + esc(m.source || 'chưa có') + (direct ? '' : ' (dự phòng — chưa lấy trực tiếp được từ mof.gov.vn)') + ' · cập nhật ' + esc(ago(m.fetchedAt)) + '</p>';
  }

  /* ============================== HỒ SƠ ============================== */
  function dmy(ts) { var d = new Date(ts); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isStandalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; }

  function pushCard() {
    var head = function (chip) {
      return '<div class="row"><span class="ic-b">' + ic('bell') + '</span><div class="sp"><h3 style="margin:0">Thông báo trên điện thoại</h3>' +
        '<div class="muted" style="font-size:13px">Nhắc văn bản quá hạn, đến hạn vào buổi sáng các ngày làm việc</div></div>' + (chip || '') + '</div>';
    };
    var msg = push.msg ? '<p class="push-msg">' + esc(push.msg) + '</p>' : '';
    if (!PUSH_OK) {
      return '<div class="card">' + head('') + '<p class="hint">' + (isIOS() && !isStandalone()
        ? 'Trên iPhone, mở bằng Safari → bấm <b>Chia sẻ</b> → <b>Thêm vào MH chính</b>, rồi mở ứng dụng từ biểu tượng vừa thêm và bật thông báo tại đây (cần iOS 16.4 trở lên).'
        : 'Trình duyệt này chưa hỗ trợ thông báo đẩy. Hãy dùng Chrome (Android) hoặc cài ứng dụng lên màn hình chính (iPhone).') + '</p></div>';
    }
    if (isIOS() && !isStandalone()) {
      return '<div class="card">' + head('') + '<p class="hint">Trên iPhone, thông báo chỉ hoạt động khi ứng dụng đã được cài lên màn hình chính: bấm <b>Chia sẻ</b> → <b>Thêm vào MH chính</b>, mở ứng dụng từ biểu tượng đó rồi quay lại mục này (cần iOS 16.4 trở lên).</p></div>';
    }
    if (push.perm === 'denied') {
      return '<div class="card">' + head('<span class="chip">Đang chặn</span>') + '<p class="hint">Thông báo đang bị chặn cho ứng dụng này. Vào Cài đặt của trình duyệt hoặc điện thoại → Thông báo → cho phép, rồi quay lại đây.</p></div>';
    }
    if (push.sub) {
      return '<div class="card">' + head('<span class="chip ok">Đang bật</span>') +
        '<div class="btn-row"><button class="btn ghost" data-act="pushTest"' + (push.busy ? ' disabled' : '') + '>Gửi thử</button><button class="btn ghost" data-act="pushOff"' + (push.busy ? ' disabled' : '') + '>Tắt</button></div>' + msg + '</div>';
    }
    return '<div class="card">' + head('') +
      '<div style="margin-top:12px"><button class="btn block" data-act="pushOn"' + (push.busy ? ' disabled' : '') + '>' + (push.busy ? '<span class="spin"></span>' : ic('bell')) + 'Bật thông báo</button></div>' + msg + '</div>';
  }

  function pushAsk() {
    if (!PUSH_OK || !push.checked || push.sub || push.perm === 'denied') return '';
    if ((isIOS() && !isStandalone()) || LS.get(K.pushAsk, false)) return '';
    return '<div class="ask"><span class="ic-b">' + ic('bell') + '</span><div class="sp"><b>Nhắc việc hằng ngày</b><span>Báo văn bản quá hạn, đến hạn</span></div>' +
      '<button class="btn" data-act="pushOn">Bật</button><button class="x" data-act="pushDismiss" aria-label="Để sau">×</button></div>';
  }

  function pageMe() {
    var me = state.me || {};
    var standalone = isStandalone();
    var th = LS.get(K.theme, 'auto');
    var sess = session ? '<div class="kv"><span>Phiên đăng nhập</span><div>' + (session.remember === false ? 'Hết hạn ' : 'Ghi nhớ đến ') + dmy(session.exp) + '</div></div>' : '';
    return '<div class="me-top">' + av(me.name, 112, me.avatar) + '<h2>' + esc(me.name) + '</h2><div class="muted">' + esc(me.title) + '</div>' +
      '<div class="row" style="justify-content:center;margin-top:8px;flex-wrap:wrap">' + (me.groupLabel ? '<span class="chip">' + esc(me.groupLabel) + '</span>' : '') + '<span class="chip">' + (me.role === 'leader' ? 'Trưởng nhóm' : 'Chuyên viên') + '</span></div></div>' +
      '<div class="card" style="margin-top:14px">' +
      '<div class="kv"><span>Email</span><div>' + esc(me.email) + '</div></div>' +
      (me.leaderName ? '<div class="kv"><span>Lãnh đạo nhóm</span><div class="who">' + av(me.leaderName, 28) + esc(me.leaderName) + '</div></div>' : '') +
      '<div class="kv"><span>Quyền xem</span><div>' + esc(me.scope ? me.scope.label : '') + (me.scope && me.scope.type === 'group' ? ' (' + me.scope.members + ' chuyên viên)' : '') + '</div></div>' +
      '<div class="kv"><span>Dữ liệu</span><div>' + (state.lastSync ? 'Cập nhật lúc ' + hm(state.lastSync) : 'Chưa đồng bộ') + '</div></div>' + sess +
      '</div>' +
      pushCard() +
      '<div class="card"><div class="row"><span class="ic-b">' + ic('palette') + '</span><div class="sp"><h3 style="margin:0">Giao diện</h3></div></div>' +
      '<div class="theme-seg">' + [['auto', 'Tự động'], ['light', 'Sáng'], ['dark', 'Tối']].map(function (t) {
        return '<button data-act="theme" data-v="' + t[0] + '" class="' + (th === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
      }).join('') + '</div></div>' +
      '<button class="btn block" data-act="refresh">' + ic('refresh') + 'Làm mới dữ liệu</button>' +
      '<div style="height:10px"></div><button class="btn ghost block" data-act="install">' + ic('phone') + (standalone ? 'Hướng dẫn cài lên thiết bị khác' : 'Cài ứng dụng lên điện thoại') + '</button>' +
      '<div style="height:10px"></div><button class="btn ghost block" data-act="logout">' + ic('out') + 'Đăng xuất</button>' +
      '<p class="small">Cổng nội bộ Vụ Quản lý quy hoạch · Phiên bản ' + VERSION + '<br>Dữ liệu chỉ dùng trong nội bộ, không chia sẻ ra ngoài.</p>';
  }

  /* ============================== NGĂN KÉO ============================== */
  function openSheet(html) {
    var s = $('#sheet'), sc = $('#scrim'); if (!s) return;
    s.innerHTML = '<div class="sheet-in"><div class="grab"></div>' + html + '</div>';
    sc.classList.add('on'); requestAnimationFrame(function () { s.classList.add('on'); });
  }
  function closeSheet() { var s = $('#sheet'), sc = $('#scrim'); if (s) s.classList.remove('on'); if (sc) sc.classList.remove('on'); }
  function quickSheet() {
    var c = state.docs && state.docs.counts || {};
    openSheet('<h3 style="margin:0 0 6px">Thao tác nhanh</h3>' +
      act('refresh', 'Làm mới dữ liệu', 'Cập nhật văn bản, tin quy hoạch, tin Bộ TC', 'refresh') +
      act('alert', 'Văn bản quá hạn', (c.qua_han || 0) + ' văn bản cần xử lý gấp', 'goOverdue') +
      act('file', 'Văn bản chờ xử lý', (c.cho_xu_ly || 0) + ' văn bản đang chờ', 'goPending') +
      act('clock', 'Tin quy hoạch 24 giờ qua', 'Tin mới cập nhật gần nhất', 'goNews24') +
      act('mega', 'Tin Bộ Tài chính', 'Tin mới nhất từ mof.gov.vn', 'mofSheet') +
      (isStandalone() ? '' : act('phone', 'Cài ứng dụng lên điện thoại', 'Hướng dẫn cho Android và iPhone', 'install')));
  }
  function act(icon, title, sub, name) { return '<button class="act" data-act="' + name + '"><span class="ic">' + ic(icon) + '</span><span><span>' + title + '</span><small>' + sub + '</small></span></button>'; }
  function mofSheet() {
    openSheet('<div class="row"><h3 style="margin:0" class="sp">Tin Bộ Tài chính</h3><span class="chip">mof.gov.vn</span></div><div id="mofSheetBox" style="margin-top:8px">' + mofListHtml() + '</div>' + mofNote());
  }


  /* ============================== CẬP NHẬT HOÀN THÀNH ============================== */
  function vnToday() { return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10); }   // ngày theo giờ Việt Nam
  function findDoc(id) { return ((state.docs && state.docs.items) || []).filter(function (x) { return x.id === id; })[0]; }
  function updHintText(it, iso) {
    if (!it || !/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
    var dmyTxt = iso.split('-').reverse().join('/'), lead = 'Ngày hoàn thành: ' + dmyTxt + '. ';
    if (it.hanIso && iso > it.hanIso) {
      var n = Math.round((Date.parse(iso) - Date.parse(it.hanIso)) / 86400000);
      return lead + 'Sau hạn ' + n + ' ngày (hạn ' + it.han + '): văn bản sẽ chuyển sang mục "Trả lời muộn".';
    }
    return lead + (it.hanIso ? 'Đúng hạn (hạn ' + it.han + ').' : '');
  }
  function updateSheet(it) {
    var today = vnToday();
    state.upd = { id: it.id, busy: false };
    openSheet(
      '<div class="row"><span class="ic-b">' + ic('edit') + '</span><div class="sp"><h3 style="margin:0">Cập nhật hoàn thành</h3><div class="muted" style="font-size:13px">Ghi vào Google Sheet của Vụ</div></div></div>' +
      '<div class="upd-doc"><b>' + esc(it.soKyHieu || 'Chưa có số ký hiệu') + '</b>' + (it.noiGui ? ' · ' + esc(it.noiGui) : '') + '<br>' + esc(it.trichYeu) + '</div>' +
      '<label class="lbl2" for="updVb">Văn bản hoàn thành</label>' +
      '<textarea class="inp area" id="updVb" rows="3" maxlength="600" placeholder="Ghi rõ số văn bản và trích yếu, ví dụ: 1368/QLQH – Về việc …" autocomplete="off"></textarea>' +
      '<label class="lbl2" for="updNg">Ngày hoàn thành</label>' +
      '<input class="inp" id="updNg" type="date" value="' + today + '" max="' + today + '"' + (it.ngayDenIso ? ' min="' + esc(it.ngayDenIso) + '"' : '') + '>' +
      '<p class="hint" id="updHint">' + esc(updHintText(it, today)) + '</p>' +
      '<div class="err2" id="updErr" role="alert"></div>' +
      '<div class="btn-row"><button class="btn ghost" data-act="closeSheet">Hủy</button><button class="btn" id="updGo" data-act="updSubmit">' + ic('check') + 'Lưu vào Sheet</button></div>' +
      '<p class="small" style="margin-top:12px">Chỉ ghi vào 2 ô "Văn bản hoàn thành" và "Ngày hoàn thành" của dòng này, và chỉ khi cả 2 ô đang trống. Tên người cập nhật được ghi chú trong ô.</p>');
    setTimeout(function () { var v = $('#updVb'); if (v) v.focus(); }, 300);
  }
  function submitUpdate() {
    var u = state.upd; if (!u || u.busy) return;
    var it = findDoc(u.id); if (!it) { closeSheet(); return; }
    var vbEl = $('#updVb'), ngEl = $('#updNg'), err = $('#updErr'), go = $('#updGo');
    if (!vbEl || !ngEl || !err || !go) return;
    var vb = (vbEl.value || '').replace(/\s+/g, ' ').trim(), ng = ngEl.value || '';
    if (!vb) { err.textContent = 'Vui lòng nhập số văn bản và trích yếu văn bản hoàn thành.'; vbEl.focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ng)) { err.textContent = 'Vui lòng chọn ngày hoàn thành.'; return; }
    if (ng > vnToday()) { err.textContent = 'Ngày hoàn thành không được sau ngày hôm nay.'; return; }
    u.busy = true; err.textContent = ''; go.disabled = true; go.innerHTML = '<span class="spin"></span>Đang lưu…';
    api('updateDoc', { id: it.id, sig: it.sig, vbHT: vb, ngayHT: ng, have: Object.keys(state.avatars) }).then(function (r) {
      mergeAvatars(r.avatars); delete r.avatars;
      var up = r.updated; delete r.updated;
      state.docs = r; saveCache('docs', r); state.docsAt = state.lastSync = Date.now(); state.docsErr = '';
      state.upd = null; closeSheet();
      toast(up && up.st === 'tra_loi_muon' ? 'Đã lưu vào Sheet. Văn bản tính là trả lời muộn ' + up.soNgayCham + ' ngày' : 'Đã lưu vào Sheet: hoàn thành đúng hạn');
      renderPage();
    }).catch(function (e) {
      u.busy = false;
      var g = $('#updGo'), er = $('#updErr');
      if (g) { g.disabled = false; g.innerHTML = ic('check') + 'Lưu vào Sheet'; }
      if (er) er.textContent = (e && e.message) || 'Không cập nhật được, vui lòng thử lại.';
      if (e && (e.code === 'stale' || e.code === 'already_done')) { if (er) er.textContent += ' Danh sách đang được làm mới.'; refreshAll(false); }
    });
  }

  /* ============================== CÀI ỨNG DỤNG (Android + iPhone) ============================== */
  var inst = { os: '' };
  function defaultOS() { return isIOS() ? 'ios' : 'android'; }
  function isAndroid() { return /android/i.test(navigator.userAgent); }
  function inApp() { return /zalo|fban|fbav|fb_iab|messenger|instagram|micromessenger|tiktok|line\//i.test(navigator.userAgent); }
  function iosSafari() { return isIOS() && !inApp() && !/crios|fxios|edgios|opios|gsa\//i.test(navigator.userAgent); }
  function appUrl() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
  function installRow() {
    if (isStandalone()) return '';
    return '<div class="ask inst"><span class="ic-b">' + ic('phone') + '</span><div class="sp"><b>Cài ứng dụng</b><span>Android và iPhone, mở như ứng dụng thường</span></div>' +
      '<button class="btn" data-act="install">Cài đặt</button></div>';
  }
  function modalOpen() { var m = $('#mSheet'); return !!(m && m.classList.contains('on')); }
  var modalActs = {
    close: function () { closeModal(); },
    osTab: function (el) { installModal(el.getAttribute('data-os')); },
    prompt: function () {
      var ev = state.installEvt; if (!ev) return;
      ev.prompt();
      ev.userChoice.then(function (c) { state.installEvt = null; if (c && c.outcome === 'accepted') { closeModal(); toast('Đang cài ứng dụng…'); } else installModal(inst.os); }).catch(function () { });
    },
    copy: function () {
      var url = appUrl();
      var done = function () { toast('Đã sao chép liên kết. Hãy dán vào trình duyệt.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { fallbackCopy(url); done(); });
      else { fallbackCopy(url); done(); }
    }
  };
  function fallbackCopy(text) {
    var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { } document.body.removeChild(t);
  }
  function ensureModal() {
    if ($('#mSheet')) return;
    var sc = document.createElement('div'); sc.id = 'mScrim'; sc.className = 'scrim'; sc.setAttribute('data-m', 'close');
    var sh = document.createElement('div'); sh.id = 'mSheet'; sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', 'Cài ứng dụng');
    document.body.appendChild(sc); document.body.appendChild(sh);
    var h = function (e) { var el = e.target.closest('[data-m]'); if (el && modalActs[el.getAttribute('data-m')]) modalActs[el.getAttribute('data-m')](el, e); };
    sc.addEventListener('click', h); sh.addEventListener('click', h);
  }
  function openModal(html) {
    ensureModal();
    var sh = $('#mSheet'), sc = $('#mScrim'), wasOn = sh.classList.contains('on');
    sh.innerHTML = '<div class="sheet-in"><div class="grab"></div>' + html + '</div>';
    sc.classList.add('on');
    if (wasOn) sh.classList.add('on'); else requestAnimationFrame(function () { sh.classList.add('on'); });
  }
  function closeModal() { var sh = $('#mSheet'), sc = $('#mScrim'); if (sh) sh.classList.remove('on'); if (sc) sc.classList.remove('on'); }
  function steps(list) {
    return '<ol class="steps">' + list.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>';
  }
  function installModal(os) {
    os = os || defaultOS();
    inst.os = os;
    var seg = '<div class="os-seg">' +
      '<button data-m="osTab" data-os="android" class="' + (os === 'android' ? 'on' : '') + '">Android</button>' +
      '<button data-m="osTab" data-os="ios" class="' + (os === 'ios' ? 'on' : '') + '">iPhone / iPad</button></div>';
    var body = '';
    if (isStandalone()) body += '<p class="hint" style="margin-top:12px"><b>Ứng dụng đang chạy từ màn hình chính trên thiết bị này.</b> Làm theo các bước dưới đây để cài lên thiết bị khác.</p>';
    if (os === 'android') {
      if (state.installEvt && !isStandalone()) {
        body += '<button class="btn block" data-m="prompt" style="margin-top:14px">' + ic('dl') + 'Cài đặt ngay</button>' +
          '<p class="hint">Android sẽ hiện hộp thoại xác nhận, bấm <b>Cài đặt</b>. Nếu không thấy, làm theo các bước bên dưới.</p>';
      }
      if (inApp()) body += '<div class="banner" style="margin-top:12px">Bạn đang mở trong ứng dụng khác (Zalo, Facebook…). Hãy bấm <b>Sao chép liên kết</b> bên dưới rồi dán vào <b>Chrome</b>.</div>';
      body += steps([
        'Mở địa chỉ này bằng <b>Chrome</b> (nếu đang xem trong Zalo hoặc Facebook: bấm dấu <b>⋮</b> hoặc <b>…</b> rồi chọn <b>Mở bằng trình duyệt</b>).',
        'Bấm nút <b>⋮</b> (ba chấm) ở góc trên bên phải của Chrome.',
        'Chọn <b>Cài đặt ứng dụng</b> (hoặc <b>Thêm vào màn hình chính</b>) rồi bấm <b>Cài đặt</b>.',
        'Mở ứng dụng từ biểu tượng mới trên màn hình chính, đăng nhập rồi bật thông báo trong mục Hồ sơ.'
      ]) + '<p class="hint">Dùng Samsung Internet: bấm <b>≡</b> → <b>Thêm trang vào</b> → <b>Màn hình chính</b>.</p>';
    } else {
      if (!iosSafari()) body += '<div class="banner" style="margin-top:12px">' + (inApp()
        ? 'Bạn đang mở trong ứng dụng khác (Zalo, Messenger…). iPhone chỉ cho cài từ <b>Safari</b>: bấm <b>Sao chép liên kết</b> bên dưới rồi dán vào Safari.'
        : 'Nên dùng <b>Safari</b> để cài. Nếu không thấy mục <b>Thêm vào MH chính</b>, hãy sao chép liên kết bên dưới và mở bằng Safari.') + '</div>';
      body += steps([
        'Mở địa chỉ này bằng <b>Safari</b>.',
        'Bấm nút <b>Chia sẻ</b> <span class="inl">' + ic('share') + '</span> (iPhone: thanh dưới cùng; iPad: góc trên).',
        'Kéo xuống, chọn <b>Thêm vào MH chính</b> (<i>Add to Home Screen</i>) rồi bấm <b>Thêm</b>.',
        'Mở ứng dụng từ biểu tượng mới trên màn hình chính, đăng nhập rồi bật thông báo trong mục Hồ sơ (cần iOS 16.4 trở lên).'
      ]);
    }
    openModal('<div class="row"><span class="ic-b">' + ic('phone') + '</span><div class="sp"><h3 style="margin:0">Cài ứng dụng lên điện thoại</h3><div class="muted" style="font-size:13px">Mở như ứng dụng thường, nhận thông báo nhắc việc</div></div></div>' +
      seg + body +
      '<button class="btn ghost block" data-m="copy" style="margin-top:6px">' + ic('copy') + 'Sao chép liên kết ứng dụng</button>' +
      '<button class="btn ghost block" data-m="close" style="margin-top:10px">Đóng</button>');
  }

  /* ============================== TẢI DỮ LIỆU ============================== */
  function docsSig(d) { try { return d ? JSON.stringify([d.counts, d.items, d.members]) : ''; } catch (e) { return ''; } }

  /* light = chỉ tải văn bản (dùng cho tự làm mới định kỳ khi đang mở ứng dụng) */
  function refreshAll(manual, done, light) {
    if (!session) { if (done) done(); return; }
    // yêu cầu cũ treo (ví dụ máy bị tạm dừng giữa chừng) không được chặn các lần làm mới sau
    if (state.loading && Date.now() - state.loadingAt < 50000) { if (done) done(); return; }
    var hadDocs = !!state.docs, prevSig = docsSig(state.docs);
    state.loading = true; state.loadingAt = state.lastTry = Date.now(); state.error = '';
    updateSyncLine();
    var have = Object.keys(state.avatars);
    var jobs = [
      api('docs', { have: have }).then(function (r) {
        mergeAvatars(r.avatars); delete r.avatars; state.docs = r; saveCache('docs', r);
        state.docsAt = state.lastSync = Date.now(); state.docsErr = '';
      }, function (e) { state.docsErr = (e && e.message) || 'Không tải được văn bản.'; throw e; })
    ];
    if (!light) {
      jobs.push(
        api('news').then(function (r) { state.news = r; saveCache('news', r); }),
        api('mof').then(function (r) { state.mof = r.mof; saveCache('mof', r.mof); renderTicker(); }),
        api('me').then(function (r) { if (r.me && state.me) { r.me.avatar = state.me.avatar || r.me.avatar; } state.me = r.me; if (session) { session.me = r.me; LS.set(K.session, session); } })
      );
    }
    var results = jobs.map(function (j) { return j.then(function () { return null; }, function (e) { return e; }); });
    Promise.all(results).then(function (errs) {
      state.loading = false;
      var bad = errs.filter(Boolean);
      var net = bad.some(function (e) { return e.code === 'network'; });
      state.offline = net && bad.length === errs.length;
      var other = bad.filter(function (e) { return e.code !== 'network' && e.code !== 'unauthorized'; })[0];
      state.error = other ? other.message : '';
      if (!session) { if (done) done(); return; }
      var changed = docsSig(state.docs) !== prevSig;
      if (light && !manual && !changed) { updateSyncLine(); if (done) done(); return; }   // không có gì mới: không vẽ lại trang
      if (!hadDocs && state.docs) state.anim = true;
      renderTicker(); renderPage();
      if (done) done();
      if (manual) toast(bad.length ? (state.offline ? 'Không có mạng — đang dùng dữ liệu đã lưu' : 'Đã cập nhật một phần dữ liệu') : 'Đã cập nhật dữ liệu');
      else if (light && changed) toast('Văn bản vừa có cập nhật mới');
    });
  }

  /* ============================== SỰ KIỆN ============================== */
  var actions = {
    quick: quickSheet,
    closeSheet: closeSheet,
    mofSheet: function () { closeSheet(); setTimeout(mofSheet, 30); },
    refresh: function () { closeSheet(); refreshAll(true); },
    goDocs: function (el) { go('docs', { docSt: el && el.getAttribute('data-st') || '', docQ: '', docWho: '', docPage: 1 }); },
    goOverdue: function () { closeSheet(); go('docs', { docSt: 'qua_han', docQ: '', docWho: '', docPage: 1 }); },
    goPending: function () { closeSheet(); go('docs', { docSt: 'cho_xu_ly', docQ: '', docWho: '', docPage: 1 }); },
    goMember: function (el) {
      var name = el.getAttribute('data-name'), m = (state.docs.members || []).filter(function (x) { return x.name === name; })[0];
      var c = m ? m.counts : {};
      var first = (CAT.filter(function (x) { return c[x.k] > 0; })[0] || CAT[2]).k;
      go('docs', { docSt: first, docWho: name, docQ: '', docPage: 1 });
    },
    goNews: function () { closeSheet(); go('news', { newsView: 'qh', newsRange: '7d', newsPage: 1 }); },
    goNews24: function () { closeSheet(); go('news', { newsView: 'qh', newsRange: '24h', newsPage: 1 }); },
    goMe: function () { go('me'); },
    docSt: function (el) { state.docSt = el.getAttribute('data-st'); state.docPage = 1; renderDocList(); },
    toggleDoc: function (el, e) {
      if (e.target.closest('a')) return;
      var id = el.getAttribute('data-id'); state.openDoc = state.openDoc === id ? null : id; el.classList.toggle('open', state.openDoc === id);
      document.querySelectorAll('.doc.open').forEach(function (n) { if (n !== el) n.classList.remove('open'); });
    },
    moreDocs: function () { state.docPage++; renderDocList(); },
    moreNews: function () { state.newsPage++; renderNewsList(); },
    newsView: function (el) { state.newsView = el.getAttribute('data-v'); renderPage(); },
    newsRange: function (el) { state.newsRange = el.getAttribute('data-r'); state.newsPage = 1; renderPage(); },
    install: function () { closeSheet(); installModal(defaultOS()); },
    docUpdate: function (el) { var it = findDoc(el.getAttribute('data-id')); if (it) updateSheet(it); },
    updSubmit: submitUpdate,
    logout: function () { if (confirm('Đăng xuất khỏi thiết bị này?')) doLogout(false); },
    theme: function (el) { LS.set(K.theme, el.getAttribute('data-v')); applyTheme(); renderPage(); },
    pushOn: enablePush,
    pushOff: disablePush,
    pushTest: testPush,
    pushDismiss: function () { LS.set(K.pushAsk, true); renderPage(); }
  };

  root.addEventListener('click', function (e) {
    var tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { go(tabBtn.getAttribute('data-tab')); return; }
    var el = e.target.closest('[data-act]');
    if (el && actions[el.getAttribute('data-act')]) actions[el.getAttribute('data-act')](el, e);
  });
  root.addEventListener('input', function (e) {
    if (e.target.id === 'docQ') { state.docQ = e.target.value; state.docPage = 1; renderDocList(); }
    if (e.target.id === 'newsQ') { state.newsQ = e.target.value; state.newsPage = 1; renderNewsList(); }
    if (e.target.id === 'updNg' && state.upd) { var di = findDoc(state.upd.id), hh = $('#updHint'); if (di && hh) hh.textContent = updHintText(di, e.target.value); }
  });
  root.addEventListener('change', function (e) {
    if (e.target.id === 'docWho') { state.docWho = e.target.value; state.docPage = 1; renderDocList(); }
    if (e.target.id === 'newsStatus') { state.newsStatus = e.target.value; state.newsPage = 1; renderNewsList(); }
    if (e.target.id === 'newsRegion') { state.newsRegion = e.target.value; state.newsPage = 1; renderNewsList(); }
  });
  root.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
  });

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); state.installEvt = e; if (modalOpen()) installModal(inst.os); });
  window.addEventListener('appinstalled', function () { state.installEvt = null; closeModal(); toast('Đã cài ứng dụng. Hãy mở từ biểu tượng trên màn hình chính.'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !session || !state.me) return;
    updateSyncLine();
    var mins = (Date.now() - (state.docsAt || 0)) / 60000;
    if (mins >= (CFG.AUTO_REFRESH_MINUTES || 1)) refreshAll(false);
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted && session && state.me) refreshAll(false); });
  window.addEventListener('online', function () { if (session) refreshAll(false); });

  /* Đang mở ứng dụng thì cứ vài phút tự tải lại văn bản; bỏ qua khi người dùng đang gõ hoặc đang mở bảng cập nhật. */
  function pollTick() {
    if (document.visibilityState !== 'visible' || !session || !state.me || state.loading) return;
    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) return;
    if (Date.now() - state.lastTry < (CFG.POLL_MINUTES || 3) * 60000) return;
    var a = document.activeElement;
    if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
    var sh = $('#sheet');
    if ((sh && sh.classList.contains('on')) || modalOpen() || state.upd) return;
    refreshAll(false, null, true);
  }
  setInterval(pollTick, 30000);
  setInterval(function () {
    var c = $('#clock'); if (c) { var n = new Date(); c.textContent = pad(n.getHours()) + ':' + pad(n.getMinutes()); }
    updateSyncLine();
  }, 15000);

  /* ============================== THÔNG BÁO ĐẨY ============================== */
  var PUSH_OK = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol !== 'file:';
  var push = { checked: false, sub: false, perm: 'default', busy: false, msg: '' };

  function keyBytes(b64u) {
    var pad4 = '='.repeat((4 - b64u.length % 4) % 4);
    var raw = atob((b64u + pad4).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function uaShort() { return (isIOS() ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Máy tính'); }
  function getSub() {
    if (!PUSH_OK) return Promise.resolve(null);
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).catch(function () { return null; });
  }
  function refreshPushState() {
    if (!PUSH_OK) { push.checked = true; return Promise.resolve(); }
    return getSub().then(function (sub) {
      push.sub = !!sub; push.perm = Notification.permission; push.checked = true;
      if (!session || !state.me) return;
      if (state.tab === 'me' || state.tab === 'home') renderPage();
    });
  }
  function pushRender() { if (state.tab === 'me' || state.tab === 'home') renderPage(); }

  function enablePush() {
    if (push.busy) return;
    if (!PUSH_OK || (isIOS() && !isStandalone())) { go('me'); return; }
    push.busy = true; push.msg = ''; pushRender();
    // requestPermission phải được gọi ngay trong lúc người dùng bấm nút
    Notification.requestPermission().then(function (perm) {
      push.perm = perm;
      if (perm !== 'granted') throw { message: perm === 'denied' ? 'Thông báo đang bị chặn. Hãy cho phép trong cài đặt của trình duyệt hoặc điện thoại.' : 'Bạn chưa cho phép thông báo.' };
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (existing) {
        if (existing) return existing;
        return api('pushKey').then(function (k) { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(k.key) }); });
      });
    }).then(function (sub) {
      mirrorSession();
      return api('pushSubscribe', { endpoint: sub.endpoint, ua: uaShort() });
    }).then(function () {
      push.sub = true; push.msg = 'Đã bật thông báo cho thiết bị này. Bấm "Gửi thử" để kiểm tra.';
      LS.set(K.pushOn, true); LS.set(K.pushSync, Date.now());
    }).catch(function (e) {
      push.msg = (e && e.message) || 'Không bật được thông báo. Vui lòng thử lại.';
    }).then(function () { push.busy = false; pushRender(); });
  }

  function disablePush() {
    if (push.busy) return;
    push.busy = true; pushRender();
    getSub().then(function (sub) {
      if (!sub) return;
      return api('pushUnsubscribe', { endpoint: sub.endpoint }).catch(function () { }).then(function () { return sub.unsubscribe(); });
    }).then(function () {
      push.sub = false; push.msg = 'Đã tắt thông báo trên thiết bị này.'; LS.set(K.pushOn, false);
    }).catch(function () { push.msg = 'Không tắt được, vui lòng thử lại.'; }).then(function () { push.busy = false; pushRender(); });
  }

  function testPush() {
    if (push.busy) return;
    push.busy = true; push.msg = ''; pushRender();
    api('pushTest').then(function (r) {
      push.msg = r.sent > 0 ? 'Đã gửi thông báo thử — vài giây nữa sẽ hiện trên máy.' : 'Máy chủ chưa gửi được thông báo (mã ' + (r.codes && r.codes.join(',') || '?') + '). Hãy tắt rồi bật lại.';
    }).catch(function (e) {
      push.msg = e.code === 'no_device' ? 'Thiết bị này chưa đăng ký nhận thông báo, hãy tắt rồi bật lại.' : e.message;
    }).then(function () { push.busy = false; pushRender(); });
  }

  /* Giữ đăng ký còn hiệu lực: làm mới trên máy chủ mỗi 12 giờ, đăng ký lại nếu trình duyệt đã xoá */
  function syncPush(force) {
    if (!PUSH_OK || !session || !LS.get(K.pushOn, false) || Notification.permission !== 'granted') return;
    if (!force && Date.now() - LS.get(K.pushSync, 0) < 12 * 3600000) return;
    navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (sub) {
        if (sub) return sub;
        return api('pushKey').then(function (k) { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(k.key) }); });
      });
    }).then(function (sub) {
      return api('pushSubscribe', { endpoint: sub.endpoint, ua: uaShort() });
    }).then(function () { LS.set(K.pushSync, Date.now()); push.sub = true; }).catch(function () { });
  }

  /* Đăng xuất: ngừng nhận thông báo trên máy này (và báo máy chủ nếu còn mã hợp lệ) */
  function pushLocalOff(token) {
    if (!PUSH_OK) return;
    getSub().then(function (sub) {
      if (!sub) return;
      var srv = token ? api('pushUnsubscribe', { endpoint: sub.endpoint }, token).catch(function () { }) : Promise.resolve();
      return srv.then(function () { return sub.unsubscribe(); });
    }).catch(function () { }).then(function () { push.sub = false; });
  }

  /* ============================== KÉO XUỐNG ĐỂ LÀM MỚI ============================== */
  var ptr = { y0: 0, on: false, d: 0 };
  function setPtr(d, spin) {
    var el = $('#ptr'); if (!el) return;
    el.style.setProperty('--p', d); el.classList.toggle('on', d > 4 || !!spin); el.classList.toggle('spin-on', !!spin);
  }
  document.addEventListener('touchstart', function (e) {
    if (!session || !state.me || state.loading || window.scrollY > 0 || e.touches.length !== 1 || ($('#sheet') && $('#sheet').classList.contains('on'))) return;
    ptr.y0 = e.touches[0].clientY; ptr.on = true; ptr.d = 0;
    var el = $('#ptr'); if (el) el.style.transition = 'none';
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!ptr.on) return;
    var d = e.touches[0].clientY - ptr.y0;
    if (d <= 0 || window.scrollY > 0) { ptr.d = 0; setPtr(0); return; }
    ptr.d = Math.min(d * 0.5, 80); setPtr(ptr.d);
  }, { passive: true });
  document.addEventListener('touchend', function () {
    if (!ptr.on) return; ptr.on = false;
    var el = $('#ptr'); if (el) el.style.transition = 'transform .25s ease, opacity .25s ease';
    if (ptr.d >= 56) { setPtr(44, true); refreshAll(true, function () { setPtr(0); }); }
    else setPtr(0);
    ptr.d = 0;
  }, { passive: true });
  document.addEventListener('touchcancel', function () { ptr.on = false; setPtr(0); }, { passive: true });

  /* ============================== SERVICE WORKER ============================== */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    var hadCtl = !!navigator.serviceWorker.controller, reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      // Có phiên bản mới: tải lại một lần, trừ khi người dùng đang gõ
      var typing = document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
      if (hadCtl && !reloading && !typing) { reloading = true; location.reload(); }
    });
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.type === 'navigate' && session && state.me) {
        try { applyLink(new URL(d.url).search); } catch (x) { }
        closeSheet(); state.anim = true; renderPage(); syncNav(); window.scrollTo(0, 0);
      } else if (d.type === 'resubscribe') { syncPush(true); }
    });
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }

  /* ============================== KHỞI ĐỘNG ============================== */
  applyTheme();
  if (session && state.me) startApp(); else renderLogin();
})();
