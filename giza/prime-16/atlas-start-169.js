/* A small shell can report failure even when a large data/runtime response is interrupted. */
(function () {
  'use strict';
  var status = document.getElementById('load-status');
  var retry = document.getElementById('load-retry');
  var app = document.getElementById('app');
  var mode = 'loading';
  var runtime, runtimeError = null;
  var refresh = new URLSearchParams(location.search).has('boot');
  var base = new URL('.', location.href);
  var deadline = setTimeout(function () { fail(new Error('превышено время запуска')); }, 45000);
  function show(message) { status.textContent = message; }
  function fail(error) {
    if (mode !== 'loading') return;
    mode = 'error';
    clearTimeout(deadline);
    app.hidden = true;
    retry.hidden = false;
    status.dataset.state = 'error';
    show('Атлас не открылся: ' + (error && error.message || 'неизвестная ошибка') + '.');
  }
  window.primeBoot = {
    register: function (fn) { if (mode === 'loading') runtime = fn; },
    ready: function () {
      if (mode !== 'loading') return;
      mode = 'ready';
      clearTimeout(deadline);
      status.dataset.state = 'ready';
      show('');
      retry.hidden = true;
    }
  };
  window.addEventListener('error', function (e) {
    if (mode === 'loading' && e.filename && /atlas-runtime-169\.js/.test(e.filename)) {
      runtimeError = new Error('модуль 3D несовместим с браузером или загрузился не полностью');
      fail(runtimeError);
    }
  });
  function asset(name, reload) {
    var url = new URL(name, base);
    if (reload) url.searchParams.set('retry', String(Date.now()));
    return url.href;
  }
  function read(name, bytes, label, reload) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 18000);
    return fetch(asset(name, reload), {signal: controller.signal, cache: reload ? 'reload' : 'default'})
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.arrayBuffer();
      }).then(function (body) {
        if (body.byteLength !== bytes) throw new Error('получен неполный файл');
        return new TextDecoder('utf-8', {fatal:true}).decode(body);
      }).then(function (body) { clearTimeout(timer); return body; }, function (error) {
        clearTimeout(timer);
        if (!reload && mode === 'loading') return read(name, bytes, label, true);
        throw new Error(label + ': ' + (error.name === 'AbortError' ? 'превышено время загрузки' : error.message));
      });
  }
  function loadRuntime(reload) {
    return new Promise(function (resolve, reject) {
      var tag = document.createElement('script');
      tag.src = asset('atlas-runtime-169.js', reload);
      var timer = setTimeout(function () { stop('превышено время загрузки модуля 3D'); }, 18000);
      function stop(message) {
        clearTimeout(timer);
        tag.remove();
        if (!reload && mode === 'loading') loadRuntime(true).then(resolve, reject);
        else reject(new Error(message));
      }
      tag.onload = function () {
        clearTimeout(timer);
        if (runtime) resolve(runtime);
        else stop('модуль 3D не зарегистрировался');
      };
      tag.onerror = function () { stop('модуль 3D недоступен'); };
      document.head.appendChild(tag);
    });
  }
  status.dataset.state = 'loading';
  show('Проверяю файлы атласа…');
  if (typeof fetch !== 'function' || typeof TextDecoder !== 'function' || typeof AbortController !== 'function') {
    fail(new Error('браузер не поддерживает загрузку данных для интерактивной сцены'));
    return;
  }
  Promise.all([
    read('atlas-surveys-169.json', 2797582, 'съёмки Гизы и каталог CF4', refresh),
    read('atlas-aux-169.json', 891945, 'дополнительные каталоги', refresh).then(JSON.parse),
    loadRuntime(refresh)
  ]).then(function (parts) {
    if (mode !== 'loading') return;
    show('Строю 3D-сцену…');
    document.getElementById('data-pack').textContent = parts[0];
    parts[2](parts[1]);
  }).catch(fail);
})();
