/* Áp dụng giao diện sáng/tối trước khi vẽ trang để không bị nháy màu. */
(function () {
  var t = 'auto';
  try { t = JSON.parse(localStorage.getItem('qlqh.theme')) || 'auto'; } catch (e) { }
  var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
})();
