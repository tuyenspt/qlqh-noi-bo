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
  var K = { session: 'qlqh.session', docs: 'qlqh.docs', news: 'qlqh.news', mof: 'qlqh.mof', avatars: 'qlqh.avatars', email: 'qlqh.lastEmail' };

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
    dl: '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/>'
  };
  function ic(name, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || '') + '</svg>'; }

  /* ------------------------------ trạng thái ------------------------------ */
  var session = LS.get(K.session, null);
  if (session && (!session.token || session.exp < Date.now())) { session = null; LS.del(K.session); }

  var state = {
    me: session ? session.me : null,
    docs: null, news: null, mof: null,
    avatars: LS.get(K.avatars, {}),
    tab: 'home',
    docSt: '', docQ: '', docWho: '', docPage: 1, openDoc: null,
    newsView: 'qh', newsRange: '24h', newsQ: '', newsStatus: '', newsRegion: '', newsPage: 1,
    loading: false, lastSync: 0, offline: false, error: '',
    installEvt: null
  };
  var DOC_PAGE = 20, NEWS_PAGE = 20;

  function loadCaches() {
    if (!session) return;
    var owner = session.me && session.me.email;
    ['docs', 'news', 'mof'].forEach(function (k) {
      var c = LS.get(K[k], null);
      if (c && (k === 'news' || k === 'mof' || c.owner === owner)) state[k] = c.data;
      if (c && c.at && c.at > state.lastSync) state.lastSync = c.at;
    });
  }
  function saveCache(k, data) { LS.set(K[k], { owner: state.me && state.me.email, at: Date.now(), data: data }); }
  function clearAll() { [K.session, K.docs, K.news, K.mof, K.avatars].forEach(LS.del); }

  /* ------------------------------ gọi API ------------------------------ */
  function api(action, payload) {
    if (!API_URL) return Promise.reject({ code: 'config', message: 'Chưa cấu hình API_URL trong config.js.' });
    var body = Object.assign({ action: action }, payload || {});
    if (session && action !== 'requestCode' && action !== 'verifyCode') body.token = session.token;
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 40000) : null;
    return fetch(API_URL, {
      method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (timer) clearTimeout(timer);
      if (!j || j.ok === false) {
        var e = { code: (j && j.error) || 'server_error', message: (j && j.message) || 'Không kết nối được máy chủ.' };
        if (e.code === 'unauthorized' && session) { doLogout(true); }
        throw e;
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
  var login = { step: 'email', email: LS.get(K.email, ''), busy: false, err: '', info: '', cool: 0 };
  var coolTimer;

  function renderLogin() {
    var codeStep = login.step === 'code';
    root.innerHTML =
      '<div class="login">' +
      '<div class="logo">QH</div><h1>Cổng nội bộ Vụ QLQH</h1>' +
      '<p class="s">' + (codeStep ? 'Nhập mã 6 số vừa gửi tới <b>' + esc(login.email) + '</b>' : 'Đăng nhập bằng email công tác đã đăng ký trong danh sách Vụ') + '</p>' +
      (!API_URL ? '<div class="banner err">Chưa cấu hình <b>API_URL</b> trong tệp config.js. Xem hướng dẫn triển khai.</div>' : '') +
      '<form id="lf" autocomplete="on">' +
      (codeStep
        ? '<input class="inp code" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" aria-label="Mã xác nhận">'
        : '<input class="inp" id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="email@gmail.com" value="' + esc(login.email) + '" aria-label="Email">') +
      '<div class="err" role="alert">' + esc(login.err) + '</div>' +
      (login.info ? '<div class="ok-msg">' + esc(login.info) + '</div>' : '') +
      '<button class="btn block" type="submit"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '<span class="spin"></span>' : '') + (codeStep ? 'Đăng nhập' : 'Gửi mã xác nhận') + '</button>' +
      '</form>' +
      (codeStep ? '<div class="links"><button class="link" id="back">Đổi email</button><button class="link" id="resend"' + (login.cool > 0 ? ' disabled style="opacity:.5"' : '') + '>' + (login.cool > 0 ? 'Gửi lại sau ' + login.cool + 's' : 'Gửi lại mã') + '</button></div>' : '') +
      '<p class="small">Mã xác nhận được gửi qua email. Chỉ các email trong danh sách Vụ mới đăng nhập được.<br>Đăng nhập một lần, dùng trong 30 ngày trên thiết bị này.</p>' +
      '</div>';
    var f = $('#lf');
    f.addEventListener('submit', function (e) { e.preventDefault(); codeStep ? submitCode() : submitEmail(); });
    if (codeStep) {
      $('#back').addEventListener('click', function () { login.step = 'email'; login.err = ''; login.info = ''; renderLogin(); });
      $('#resend').addEventListener('click', function () { sendCode(true); });
      var c = $('#code'); c.focus();
      c.addEventListener('input', function () { c.value = c.value.replace(/\D/g, '').slice(0, 6); if (c.value.length === 6) submitCode(); });
    } else if (!login.email) { $('#email').focus(); }
  }
  function setBusy(b) { login.busy = b; var btn = $('#lf button[type=submit]'); if (btn) { btn.disabled = b; } }

  function sendCode(resend) {
    login.err = ''; login.info = '';
    var email = $('#email') ? $('#email').value.trim().toLowerCase() : login.email;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { login.err = 'Vui lòng nhập email hợp lệ.'; renderLogin(); return; }
    login.email = email; LS.set(K.email, email); setBusy(true);
    api('requestCode', { email: email }).then(function () {
      login.busy = false; login.step = 'code'; login.info = resend ? 'Đã gửi lại mã.' : '';
      startCool(60); renderLogin();
    }).catch(function (e) { login.busy = false; login.err = e.message; renderLogin(); });
  }
  function submitEmail() { sendCode(false); }
  function startCool(s) {
    login.cool = s; clearInterval(coolTimer);
    coolTimer = setInterval(function () {
      login.cool--; var r = $('#resend');
      if (login.cool <= 0) { clearInterval(coolTimer); if (r) { r.disabled = false; r.style.opacity = ''; r.textContent = 'Gửi lại mã'; } }
      else if (r) { r.textContent = 'Gửi lại sau ' + login.cool + 's'; }
    }, 1000);
  }
  function submitCode() {
    var code = ($('#code').value || '').replace(/\D/g, '');
    if (code.length !== 6 || login.busy) { if (code.length !== 6) { login.err = 'Mã gồm 6 chữ số.'; renderLogin(); } return; }
    login.err = ''; setBusy(true);
    api('verifyCode', { email: login.email, code: code }).then(function (r) {
      session = { token: r.token, exp: r.exp, me: r.me };
      LS.set(K.session, session);
      state.me = r.me; state.docs = state.news = state.mof = null;
      [K.docs, K.news, K.mof].forEach(LS.del);
      if (r.me.avatar) { state.avatars[r.me.key] = r.me.avatar; LS.set(K.avatars, state.avatars); }
      login.busy = false; login.step = 'email';
      startApp();
    }).catch(function (e) { login.busy = false; login.err = e.message; renderLogin(); });
  }

  function doLogout(silent) {
    clearAll(); session = null; state.me = null; state.docs = state.news = state.mof = null; state.avatars = {};
    login.step = 'email'; login.err = silent ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.' : ''; login.info = '';
    closeSheet(); renderLogin();
  }

  /* ============================== KHUNG ỨNG DỤNG ============================== */
  function startApp() {
    loadCaches();
    state.tab = 'home';
    renderShell();
    refreshAll(false);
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
      '<div class="kick">Cổng nội bộ QLQH</div>' +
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
        return '<button class="stat ' + cat.cls + '" data-act="goDocs" data-st="' + cat.k + '"><div class="n">' + (c[cat.k] || 0) + '</div><div class="l">' + cat.label + '</div></button>';
      }).join('') + '</div>' +
        '<div class="kpi"><div><b>' + c.tong + '</b><span>Tổng văn bản</span></div><div><b>' + (c.hoan_thanh + c.tra_loi_muon) + '</b><span>Đã hoàn thành</span></div><div><b>' + (c.tyLeDungHan === null ? '—' : c.tyLeDungHan + '%') + '</b><span>Đúng hạn</span></div></div>';
    }
    var head = '<div class="section-t"><h2>Văn bản tính đến ' + esc(d ? d.asOf : '…') + '</h2><button data-act="refresh">Làm mới</button></div>';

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

    return hero + head + stats + team + newsBlock + quick;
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
      '<p class="sub">Tính đến ' + esc(d.asOf) + ' · sheet ' + esc((d.sheets || []).join(', ')) + '</p>' +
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
  function pageMe() {
    var me = state.me || {};
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone;
    var standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    return '<div class="me-top">' + av(me.name, 112, me.avatar) + '<h2>' + esc(me.name) + '</h2><div class="muted">' + esc(me.title) + '</div>' +
      '<div class="row" style="justify-content:center;margin-top:8px;flex-wrap:wrap">' + (me.groupLabel ? '<span class="chip">' + esc(me.groupLabel) + '</span>' : '') + '<span class="chip">' + (me.role === 'leader' ? 'Trưởng nhóm' : 'Chuyên viên') + '</span></div></div>' +
      '<div class="card" style="margin-top:14px">' +
      '<div class="kv"><span>Email</span><div>' + esc(me.email) + '</div></div>' +
      (me.leaderName ? '<div class="kv"><span>Lãnh đạo nhóm</span><div class="who">' + av(me.leaderName, 28) + esc(me.leaderName) + '</div></div>' : '') +
      '<div class="kv"><span>Quyền xem</span><div>' + esc(me.scope ? me.scope.label : '') + (me.scope && me.scope.type === 'group' ? ' (' + me.scope.members + ' chuyên viên)' : '') + '</div></div>' +
      '<div class="kv"><span>Dữ liệu</span><div>' + (state.lastSync ? 'Cập nhật lúc ' + hm(state.lastSync) : 'Chưa đồng bộ') + '</div></div>' +
      '</div>' +
      '<button class="btn block" data-act="refresh">' + ic('refresh') + 'Làm mới dữ liệu</button>' +
      (state.installEvt && !standalone ? '<div style="height:10px"></div><button class="btn ghost block" data-act="install">' + ic('dl') + 'Cài ứng dụng lên màn hình chính</button>' : '') +
      (ios ? '<div class="card" style="margin-top:12px"><h3>Cài lên iPhone</h3><p class="muted" style="margin:0">Mở bằng Safari, bấm nút <b>Chia sẻ</b> rồi chọn <b>Thêm vào MH chính</b>.</p></div>' : '') +
      '<div style="height:10px"></div><button class="btn ghost block" data-act="logout">' + ic('out') + 'Đăng xuất</button>' +
      '<p class="small">Cổng nội bộ Vụ Quản lý quy hoạch · Phiên bản 1.0<br>Dữ liệu chỉ dùng trong nội bộ, không chia sẻ ra ngoài.</p>';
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
      act('mega', 'Tin Bộ Tài chính', 'Tin mới nhất từ mof.gov.vn', 'mofSheet'));
  }
  function act(icon, title, sub, name) { return '<button class="act" data-act="' + name + '"><span class="ic">' + ic(icon) + '</span><span><span>' + title + '</span><small>' + sub + '</small></span></button>'; }
  function mofSheet() {
    openSheet('<div class="row"><h3 style="margin:0" class="sp">Tin Bộ Tài chính</h3><span class="chip">mof.gov.vn</span></div><div id="mofSheetBox" style="margin-top:8px">' + mofListHtml() + '</div>' + mofNote());
  }

  /* ============================== TẢI DỮ LIỆU ============================== */
  function refreshAll(manual) {
    if (state.loading || !session) return;
    state.loading = true; state.error = '';
    var have = Object.keys(state.avatars);
    var jobs = [
      api('docs', { have: have }).then(function (r) { mergeAvatars(r.avatars); delete r.avatars; state.docs = r; saveCache('docs', r); }),
      api('news').then(function (r) { state.news = r; saveCache('news', r); }),
      api('mof').then(function (r) { state.mof = r.mof; saveCache('mof', r.mof); renderTicker(); }),
      api('me').then(function (r) { if (r.me && state.me) { r.me.avatar = state.me.avatar || r.me.avatar; } state.me = r.me; if (session) { session.me = r.me; LS.set(K.session, session); } })
    ];
    var results = jobs.map(function (j) { return j.then(function () { return null; }, function (e) { return e; }); });
    Promise.all(results).then(function (errs) {
      state.loading = false;
      var bad = errs.filter(Boolean);
      var net = bad.some(function (e) { return e.code === 'network'; });
      state.offline = net && bad.length === errs.length;
      var other = bad.filter(function (e) { return e.code !== 'network' && e.code !== 'unauthorized'; })[0];
      state.error = other ? other.message : '';
      if (bad.length < errs.length) state.lastSync = Date.now();
      if (!session) return;
      renderTicker(); renderPage();
      if (manual) toast(bad.length ? (state.offline ? 'Không có mạng — đang dùng dữ liệu đã lưu' : 'Đã cập nhật một phần dữ liệu') : 'Đã cập nhật dữ liệu');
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
    install: function () {
      if (!state.installEvt) return;
      state.installEvt.prompt(); state.installEvt.userChoice.then(function () { state.installEvt = null; renderPage(); });
    },
    logout: function () { if (confirm('Đăng xuất khỏi thiết bị này?')) doLogout(false); }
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
  });
  root.addEventListener('change', function (e) {
    if (e.target.id === 'docWho') { state.docWho = e.target.value; state.docPage = 1; renderDocList(); }
    if (e.target.id === 'newsStatus') { state.newsStatus = e.target.value; state.newsPage = 1; renderNewsList(); }
    if (e.target.id === 'newsRegion') { state.newsRegion = e.target.value; state.newsPage = 1; renderNewsList(); }
  });
  root.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
  });

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); state.installEvt = e; if (state.tab === 'me') renderPage(); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !session || !state.me) return;
    var mins = (Date.now() - state.lastSync) / 60000;
    if (mins >= (CFG.AUTO_REFRESH_MINUTES || 5)) refreshAll(false);
  });
  window.addEventListener('online', function () { if (session) refreshAll(false); });
  setInterval(function () {
    var c = $('#clock'); if (c) { var n = new Date(); c.textContent = pad(n.getHours()) + ':' + pad(n.getMinutes()); }
  }, 15000);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }

  /* ============================== KHỞI ĐỘNG ============================== */
  if (session && state.me) startApp(); else renderLogin();
})();
