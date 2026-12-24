// The page already shows the details of a known release. This replaces them with the newest one, so
// the site needs no edit when a version is published. If GitHub cannot be reached, nothing changes.
(function () {
  'use strict';
  var repository = 'https://api.github.com/repos/fazeel15/prodiasto-printdesk-releases/releases';

  function read(url) {
    return fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (reply) {
      if (!reply.ok) throw new Error('HTTP ' + reply.status);
      return reply.json();
    });
  }

  function day(iso) {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }

  function put(root, name, value) {
    var target = root.querySelector('[data-' + name + ']');
    if (target && value) target.textContent = value;
  }

  var files = document.querySelectorAll('[data-file]');
  if (files.length) {
    read(repository + '/latest').then(function (release) {
      if (!/^v\d+\.\d+\.\d+$/.test(release.tag_name)) return;
      files.forEach(function (card) {
        var asset = release.assets.find(function (a) { return a.name === card.dataset.file; });
        if (!asset) return;
        put(card, 'version', release.tag_name.slice(1));
        put(card, 'date', day(release.published_at));
        put(card, 'size', Math.round(asset.size / 1e6) + ' MB');
        var hash = /^sha256:([0-9a-f]{64})$/.exec(asset.digest || '');
        put(card, 'hash', hash ? hash[1] : 'See SHA256SUMS.txt on the release page');
      });
    }).catch(function () { });

    read('store.json').then(function (store) {
      if (!/^https:\/\/(apps|www)\.microsoft\.com\//.test(store.url || '')) return;
      var box = document.querySelector('.store');
      box.querySelector('a').href = store.url;
      box.hidden = false;
    }).catch(function () { });
  }

  // Versions published after this page was written, in the same form as the ones below them.
  var history = document.querySelector('[data-history]');
  if (history) {
    read(repository + '?per_page=20').then(function (releases) {
      var newest = history.dataset.history.split('.').map(Number);
      releases.filter(function (r) {
        var v = /^v(\d+)\.(\d+)\.(\d+)$/.exec(r.tag_name);
        if (!v || r.draft || r.prerelease) return false;
        for (var i = 0; i < 3; i++) if (+v[i + 1] !== newest[i]) return +v[i + 1] > newest[i];
        return false;
      }).reverse().forEach(function (r) {
        var part = document.createElement('div');
        add(part, 'h2', r.tag_name.slice(1));
        add(part, 'p', day(r.published_at)).className = 'date';
        var list = null;
        (r.body || '').split(/\r?\n/).forEach(function (line) {
          if (/^### /.test(line)) { add(part, 'h3', line.slice(4)); list = null; }
          else if (/^- /.test(line)) { list = list || add(part, 'ul', ''); add(list, 'li', line.slice(2)); }
          else if (line.trim()) { add(part, 'p', line); list = null; }
        });
        history.prepend(part);
      });
    }).catch(function () { });
  }

  function add(parent, tag, text) {
    var node = document.createElement(tag);
    node.textContent = text;
    return parent.appendChild(node);
  }
})();
