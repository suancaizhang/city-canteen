(function () {
  'use strict';
  var I=window.CanteenI18n;
  var loading = document.getElementById('loading');
  var done = false,lastTitle='',lastDetail='';
  I.onChange(function(){if(!done)show(lastTitle,lastDetail);});
  function show(title, detail) {
    if (done) return;
    lastTitle=title;lastDetail=detail;
    loading.hidden = false;
    loading.textContent = I.text(title);
    var small = document.createElement('small');
    small.textContent = I.text(detail || '正在准备三维场景，请稍候。');
    loading.appendChild(small);
    var homeStatus = document.getElementById('lobby-status');
    if (homeStatus && document.body.getAttribute('data-screen') === 'home') homeStatus.textContent = I.text(title) + ' ' + I.text(detail || '菜单即将就绪。');
  }
  var timer = setTimeout(function () {
    show('3D 灶台启动未完成', '请在 Chrome / Edge 中打开本机试玩入口。如果仍无法启动，请把此处提示发给我。');
  }, 15000);
  window.CanteenStartup = {
    phase: function (message) { show(message); },
    ready: function () { done = true; clearTimeout(timer); },
    error: function (message) { clearTimeout(timer); show('3D 灶台未能启动', message); }
  };
  window.addEventListener('error', function (event) {
    if (done) return;
    var script = event.target && event.target.tagName === 'SCRIPT';
    window.CanteenStartup.error(script ? '游戏脚本未能加载，请使用完整浏览器打开本机试玩入口。' : I.format('error.startup',{message:I.text(event.message || '脚本执行失败')}));
  }, true);
  window.addEventListener('unhandledrejection', function (event) {
    if (!done) window.CanteenStartup.error(I.format('error.startup',{message:I.text(event.reason && event.reason.message || '初始化未完成')}));
  });
  window.addEventListener('securitypolicyviolation', function (event) {
    if (!done && String(event.violatedDirective).indexOf('script-src') === 0) {
      window.CanteenStartup.error('当前预览限制了脚本运行。请在完整浏览器打开本机试玩入口。');
    }
  });
  show(document.body.getAttribute('data-screen') === 'home' ? '正在准备城市菜单…' : '正在加载 3D 引擎…');
}());
