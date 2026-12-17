/* Key bar: asks the visitor for a free Gemini API key before anything runs.
   The key stays in this browser (localStorage) and is attached to this site's /api/ calls only. */
(function () {
  const KEY = 'gemini_api_key';
  const get = () => { try { return localStorage.getItem(KEY) || ''; } catch { return window.__gk || ''; } };
  const set = (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { window.__gk = v; } };

  const css = `
  .kb{max-width:1180px;margin:14px auto 0;padding:0 18px}
  .kb-in{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:#fff3b0;border:3px solid #1f1a17;border-radius:16px;box-shadow:4px 4px 0 #1f1a17;padding:12px 14px;font-family:Lexend,system-ui,sans-serif;color:#1f1a17}
  .kb-in.ok{background:#d6f5e3}
  .kb-in b{font-family:Fredoka,sans-serif;font-size:17px}
  .kb-txt{flex:1 1 260px;font-size:14px;line-height:1.4}
  .kb-txt a{color:#1f1a17;font-weight:700}
  .kb-row{display:flex;gap:8px;flex:1 1 300px}
  .kb input{flex:1;min-width:0;border:2.5px solid #1f1a17;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;background:#fff}
  .kb button{border:2.5px solid #1f1a17;border-radius:10px;background:#1f1a17;color:#fff;font-weight:700;padding:8px 14px;cursor:pointer;font:inherit}
  .kb button.l{background:#fff;color:#1f1a17}
  .kb-in.shake{animation:kbshake .45s}
  @keyframes kbshake{20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const bar = document.createElement('div');
  bar.className = 'kb';
  document.body.prepend(bar);

  function draw() {
    const k = get();
    if (k) {
      bar.innerHTML = `<div class="kb-in ok"><span style="font-size:22px">🔑</span><div class="kb-txt"><b>Gemini key added</b> · ends in …${k.slice(-4)}. It stays in this browser only.</div><button class="l" id="kb-x">Remove key</button></div>`;
      bar.querySelector('#kb-x').onclick = () => { set(''); draw(); };
    } else {
      bar.innerHTML = `<div class="kb-in" id="kb-box"><span style="font-size:22px">🔑</span>
        <div class="kb-txt"><b>Step 0: add your free Gemini API key before running.</b><br>
        Get one in a minute at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> (free, no card). It stays in your browser and is only sent with your own requests.</div>
        <form class="kb-row" id="kb-f"><input id="kb-i" type="password" placeholder="Paste your key (starts with AIza…)" autocomplete="off"><button>Save</button></form></div>`;
      bar.querySelector('#kb-f').onsubmit = (e) => {
        e.preventDefault();
        const v = bar.querySelector('#kb-i').value.trim();
        if (v.length < 20) { nudge(); return; }
        set(v); draw();
      };
    }
  }
  function nudge() {
    const box = bar.querySelector('.kb-in');
    bar.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    const i = bar.querySelector('#kb-i'); if (i) i.focus();
  }
  draw();

  // Attach the key to this site's own /api/ calls; refuse to call without one.
  const orig = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input.url;
    if (/^\/api\//.test(url) || url.startsWith(location.origin + '/api/')) {
      const k = get();
      if (!k) { nudge(); return Promise.reject(new Error('Add your free Gemini API key at the top first.')); }
      init = init || {};
      init.headers = Object.assign({}, init.headers || {}, { 'x-gemini-key': k });
    }
    return orig(input, init);
  };
  window.hasGeminiKey = () => !!get();
  window.askForGeminiKey = nudge;
})();
