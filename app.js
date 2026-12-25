// Versions published after whats-new.html was written are read from the public releases repository, in the
// same form as the ones on the page. If GitHub cannot be reached, nothing changes.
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
