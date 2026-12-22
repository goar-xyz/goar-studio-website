/* GOAR STUDIO UNIFIED WEB APP (1:1 Android App UI + Cloud E2EE + LAN Pair) */
(function () {
  var state = window.state = {
    mode: localStorage.getItem('goar_webchat_mode') || 'cloud',
    lanBaseUrl: localStorage.getItem('goar_webchat_lan_url') || '',
    pin: localStorage.getItem('goar_webui_token') || '',
    workspace: null,
    activeTab: 'chat',
    activeChatId: null,
    activeChatCreatedAt: null,
    chatHistory: [],
    conversations: [],
    apps: [],
    settingsCat: 'provider',
    advancedExpanded: false,
    starterShift: 0,
    activeFlow: null,
    briefDesignSlug: 'minimalism-swiss-style',
    briefGameDim: '2D',
    wsOpenFile: '',
    isSending: false
  };

  var PROVIDER_ENDPOINTS = {
    openai: { url: 'https://api.openai.com/v1/chat/completions', defaultModel: 'gpt-4o-mini', kind: 'openai' },
    openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', defaultModel: 'openai/gpt-4o-mini', kind: 'openai' },
    gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', defaultModel: 'gemini-2.5-flash', kind: 'openai' },
    deepseek: { url: 'https://api.deepseek.com/v1/chat/completions', defaultModel: 'deepseek-chat', kind: 'openai' },
    groq: { url: 'https://api.groq.com/openai/v1/chat/completions', defaultModel: 'llama-3.3-70b-versatile', kind: 'openai' },
    mistralai: { url: 'https://api.mistral.ai/v1/chat/completions', defaultModel: 'mistral-small-latest', kind: 'openai' },
    mistral: { url: 'https://api.mistral.ai/v1/chat/completions', defaultModel: 'mistral-small-latest', kind: 'openai' },
    xai: { url: 'https://api.x.ai/v1/chat/completions', defaultModel: 'grok-3-mini', kind: 'openai' },
    nvidia: { url: 'https://integrate.api.nvidia.com/v1/chat/completions', defaultModel: 'meta/llama-3.3-70b-instruct', kind: 'openai' },
    anthropic: { url: 'https://api.anthropic.com/v1/messages', defaultModel: 'claude-sonnet-4-5-20250929', kind: 'anthropic' }
  };

  var STARTER_FLOWS = [
    { id: 'build_website', label: 'Build Website', kicker: 'WEBSITE STUDIO - DESIGN.MD', title: 'Choose a visual system & copy', sub: 'Pick a DESIGN.md aesthetic and launch your build.' },
    { id: 'build_game', label: 'Build Game', kicker: 'GAME ENGINE STUDIO', title: 'Choose 2D or 3D engine', sub: 'Select 2D arcade or 3D WebGL game.' },
    { id: 'build_app', label: 'Build App', kicker: 'FULL-STACK APP BUILDER', title: 'Describe your app or tool', sub: 'Goar plans architecture and generates live UI.' },
    { id: 'deep_research', label: 'Research', kicker: 'AUTONOMOUS RESEARCH', title: 'What should Goar investigate?', sub: 'Structured synthesis with citations.' },
    { id: 'connect_automate', label: 'Connect Apps', kicker: 'CONNECTED APPS (MCP)', title: 'Connect an MCP server', sub: 'Sync MCP servers across web and Android.' },
    { id: 'create_media', label: 'Create Media', kicker: 'CREATIVE STUDIO', title: 'Generate images, video, or audio', sub: 'Routes to connected providers or local Stable Diffusion.' }
  ];

  var SETTINGS_GROUPS = [
    { title: 'AI & Models', items: [
      { key: 'provider', title: 'AI Providers & Vault', desc: 'AES-256-GCM synced BYOK keys & models' },
      { key: 'imagegen', title: 'Image, Video & Audio', desc: 'Offline Image Studio (LAN Pair)' }
    ]},
    { title: 'Apps & Extensions', items: [
      { key: 'mcp', title: 'Connected Apps', desc: 'Synced MCP servers' }
    ]},
    { title: 'App & Privacy', items: [
      { key: 'appearance', title: 'Appearance', desc: 'Theme & display mode' },
      { key: 'usage', title: 'Usage & Storage', desc: 'Synced model token ledger' },
      { key: 'about', title: 'About', desc: 'Privacy, terms, data protection & licenses' }
    ]}
  ];
  var ADVANCED_ITEMS = [
    { key: 'sandbox', title: 'Workspace Computer', desc: 'Alpine 3.21 & One-Tap Tool Packs (LAN)' },
    { key: 'phone', title: 'Phone SDK Tools', desc: 'Zero-permission Android intents (LAN)' }
  ];

  function normProv(p) { return String(p || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function maskKey(k) { var s = String(k || ''); return s.length <= 8 ? '****' : s.slice(0, 4) + '...' + s.slice(-4); }
  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }
  function track(ev, d) { if (window.goarAnalytics && window.goarAnalytics.track) window.goarAnalytics.track(ev, d || {}); }
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(function () { el.style.display = 'none'; }, 3000);
  }
  function setStatus(lbl, cls) {
    var h = document.getElementById('statHealth');
    var d = document.getElementById('statusDot');
    if (h) h.textContent = lbl;
    if (d) { d.classList.remove('online', 'offline'); if (cls) d.classList.add(cls); }
  }
  function lanApi(path, opts) {
    var base = String(state.lanBaseUrl || '').replace(/\/+$/, '');
    if (!base) return Promise.reject(new Error('Enter your Android LAN URL first.'));
    var o = opts || {};
    var headers = Object.assign({}, o.headers || {}, { 'X-Goar-Token': state.pin });
    if (o.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    return fetch(base + path, Object.assign({}, o, { headers: headers })).then(function (r) {
      if (r.status === 401) throw new Error('Invalid 6-digit PIN.');
      return r.json();
    });
  }
  function isMobile() { return window.innerWidth < 840; }

  window.applyThemeMode = function (mode) {
    var t = String(mode || 'DARK').toLowerCase() === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('goar_webui_theme', t);
    document.querySelectorAll('[data-themebtn]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-themebtn') === t.toUpperCase());
    });
  };
  var savedTheme = localStorage.getItem('goar_webui_theme');
  if (savedTheme === 'light' || savedTheme === 'dark') window.applyThemeMode(savedTheme);

  window.toggleDrawer = function () {
    var d = document.getElementById('appDrawer');
    var s = document.getElementById('drawerScrim');
    if (isMobile()) { var o = d.classList.toggle('open-mobile'); s.classList.toggle('show', o); }
    else d.classList.toggle('collapsed');
  };
  window.closeDrawer = function () {
    document.getElementById('appDrawer').classList.remove('open-mobile');
    document.getElementById('drawerScrim').classList.remove('show');
  };
  window.toggleWorkspaceSection = function () {
    var g = document.getElementById('workspaceNavGroup');
    g.hidden = !g.hidden;
  };
  function closeAllPopovers() {
    ['addMenu', 'modelPopover'].forEach(function (id) { var el = document.getElementById(id); if (el) el.hidden = true; });
  }
  document.addEventListener('click', function (e) { if (!e.target.closest('.menu-anchor')) closeAllPopovers(); });
  window.toggleAddMenu = function (e) { e.stopPropagation(); var m = document.getElementById('addMenu'); var s = m.hidden; closeAllPopovers(); m.hidden = !s; };
  window.toggleModelPicker = function (e) { e.stopPropagation(); var m = document.getElementById('modelPopover'); var s = m.hidden; closeAllPopovers(); m.hidden = !s; };

  function renderModeUi() {
    document.getElementById('modeCloudBtn').classList.toggle('active', state.mode === 'cloud');
    document.getElementById('modeLanBtn').classList.toggle('active', state.mode === 'lan');
    document.getElementById('lanPairControls').hidden = state.mode !== 'lan';
  }
  window.setMode = function (mode) {
    state.mode = mode === 'lan' ? 'lan' : 'cloud';
    localStorage.setItem('goar_webchat_mode', state.mode);
    renderModeUi();
    track('webchat_mode_switch', { label: state.mode });
    window.refreshWorkspace();
  };
  window.saveLanPairing = function () {
    state.lanBaseUrl = val('lanBaseUrl').trim();
    state.pin = val('pinInput').trim();
    localStorage.setItem('goar_webchat_lan_url', state.lanBaseUrl);
    localStorage.setItem('goar_webui_token', state.pin);
    window.refreshWorkspace();
  };

  function updateTopBarChrome() {
    var isChat = state.activeTab === 'chat';
    var hasMsgs = state.chatHistory.length > 0;
    document.getElementById('menuIconBars').hidden = !isChat;
    document.getElementById('menuIconBack').hidden = isChat;
    var titleEl = document.getElementById('activeViewTitle');
    var labels = { chat: 'Goar', apps: 'My Apps & Files', browser: 'Studio Browser', tasks: 'Automations', settings: 'Settings' };
    titleEl.textContent = labels[state.activeTab] || 'Goar';
    titleEl.classList.toggle('is-hidden', isChat && !hasMsgs);
  }
  document.getElementById('menuToggle').addEventListener('click', function () {
    if (state.activeTab !== 'chat') window.switchTab('chat');
    else window.toggleDrawer();
  });

  window.switchTab = function (id, sub) {
    state.activeTab = id;
    document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
    document.querySelectorAll('.drawer-row[data-tab]').forEach(function (r) { r.classList.toggle('active', r.getAttribute('data-tab') === id); });
    var target = document.getElementById('panel-' + id);
    if (target) target.classList.add('active');
    if (isMobile()) window.closeDrawer();
    updateTopBarChrome();
    if (id === 'apps') window.switchAppsSubtab(sub || 'built');
    if (id === 'tasks') window.loadTasks();
    if (id === 'settings') { renderSettingsNav(''); window.openSettingsCategory(sub || state.settingsCat); }
    if (id === 'browser') { var fr = document.getElementById('studioBrowserFrame'); if (fr && !fr.src) window.browserOpen('https://goarxyz.com'); }
  };
  window.openAppsMediaBadge = function () { window.switchTab('apps', 'built'); };

  /* Starter Templates Strip */
  function renderStarterStrip() {
    var strip = document.getElementById('starterStrip');
    if (!strip) return;
    var n = STARTER_FLOWS.length;
    var shift = ((state.starterShift % n) + n) % n;
    var ordered = STARTER_FLOWS.slice(shift).concat(STARTER_FLOWS.slice(0, shift));
    strip.innerHTML = '<button type="button" class="starter-shuffle" onclick="cycleStarterStrip()" aria-label="Cycle templates">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg></button>' +
      ordered.map(function (f) { return '<button type="button" class="starter-chip" onclick="openStarterBrief(\'' + f.id + '\')">' + esc(f.label) + '</button>'; }).join('');
  }
  window.cycleStarterStrip = function () { state.starterShift += 1; renderStarterStrip(); };
  window.openStarterBrief = function (id) {
    var f = STARTER_FLOWS.find(function (x) { return x.id === id; });
    if (!f) return;
    state.activeFlow = f;
    document.getElementById('starterPromptsWrap').hidden = true;
    var box = document.getElementById('starterBriefCard');
    box.innerHTML = '<div class="panel-head"><span class="brief-kicker">' + esc(f.kicker) + '</span><button type="button" class="icon-plain" onclick="dismissStarterBrief()">Close</button></div>' +
      '<div><strong>' + esc(f.title) + '</strong><div class="muted">' + esc(f.sub) + '</div></div>' +
      '<input id="briefNotes" placeholder="Describe what you want to build..." />' +
      '<div class="btn-row" style="justify-content:flex-end;"><button type="button" class="btn-primary btn-sm" onclick="submitStarterBrief()">Start Building</button></div>';
    box.hidden = false;
  };
  window.dismissStarterBrief = function () {
    state.activeFlow = null;
    document.getElementById('starterBriefCard').hidden = true;
    if (!state.chatHistory.length) document.getElementById('starterPromptsWrap').hidden = false;
  };
  window.submitStarterBrief = function () {
    var f = state.activeFlow;
    var notes = val('briefNotes').trim();
    window.dismissStarterBrief();
    document.getElementById('chatInput').value = f.label + ': ' + (notes || 'Build something clean and production-ready.');
    window.sendChat();
  };

  /* Chat Rendering */
  function appendMsg(role, text) {
    var log = document.getElementById('chatMessages');
    var w = document.getElementById('chatWelcome');
    if (w) w.remove();
    var el = document.createElement('div');
    el.className = 'msg ' + role;
    if (role === 'user') el.textContent = text;
    else {
      el.innerHTML = '<div style="white-space:pre-wrap;">' + esc(text) + '</div>';
    }
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    document.getElementById('starterPromptsWrap').hidden = true;
    updateTopBarChrome();
  }
  window.startNewChat = function () {
    state.activeChatId = 'web-' + Date.now();
    state.activeChatCreatedAt = Date.now();
    state.chatHistory = [];
    document.getElementById('chatMessages').innerHTML =
      '<div id="chatWelcome" class="chat-welcome"><div class="welcome-halo">' +
      '<img class="welcome-logo mark-dark" src="assets/ic_goar_mark.png" alt="Goar Studio" />' +
      '<img class="welcome-logo mark-light" src="assets/ic_goar_mark_black.png" alt="Goar Studio" />' +
      '</div><div class="welcome-rule"></div><p class="welcome-quote">It all starts with an idea.</p></div>';
    document.getElementById('starterPromptsWrap').hidden = false;
    window.switchTab('chat');
  };
  window.compactCurrentChat = function () {
    if (state.chatHistory.length < 4) return toast('Conversation is already compact.');
    state.chatHistory = state.chatHistory.slice(-4);
    toast('Compacted conversation context');
  };

  function populateModelSelect() {
    var sel = document.getElementById('modelSelect');
    var list = document.getElementById('modelPickerList');
    var lbl = document.getElementById('modelPillLabel');
    var options = [];
    if (state.mode === 'cloud' && state.workspace) {
      ((state.workspace.keyVault && state.workspace.keyVault.apiKeys) || []).forEach(function (entry) {
        var p = normProv(entry.provider);
        if (PROVIDER_ENDPOINTS[p]) options.push({ value: p + '::' + PROVIDER_ENDPOINTS[p].defaultModel, label: entry.provider + ' - ' + PROVIDER_ENDPOINTS[p].defaultModel });
      });
    } else if (state.mode === 'lan' && state.workspace && state.workspace.enabledModels) {
      state.workspace.enabledModels.forEach(function (m) { options.push({ value: m, label: m }); });
    }
    if (!options.length) {
      sel.innerHTML = '<option value="auto">No provider key</option>';
      list.innerHTML = '<div class="muted" style="padding:8px;">Add a key in Settings -> AI Providers & Vault.</div>';
      lbl.textContent = 'Select model';
      return;
    }
    sel.innerHTML = options.map(function (o) { return '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>'; }).join('');
    list.innerHTML = options.map(function (o) { return '<button type="button" class="menu-item" onclick="pickWebModel(\'' + esc(o.value) + '\',\'' + esc(o.label) + '\')">' + esc(o.label) + '</button>'; }).join('');
    lbl.textContent = options[0].label.slice(0, 22);
  }
  window.filterModelPicker = function () {};
  window.pickWebModel = function (v, l) {
    document.getElementById('modelSelect').value = v;
    document.getElementById('modelPillLabel').textContent = l.slice(0, 22);
    closeAllPopovers();
  };

  /* Send Chat (Cloud E2EE BYOK or LAN Pair) */
  function sendCloudChat(btn) {
    var chosen = val('modelSelect');
    var keys = (state.workspace && state.workspace.keyVault && state.workspace.keyVault.apiKeys) || [];
    var provider = '', model = '';
    if (chosen.indexOf('::') !== -1) {
      var parts = chosen.split('::');
      provider = normProv(parts[0]);
      model = parts[1];
    } else if (keys.length) {
      for (var i = 0; i < keys.length; i++) {
        var pk = normProv(keys[i].provider);
        if (PROVIDER_ENDPOINTS[pk]) { provider = pk; model = PROVIDER_ENDPOINTS[pk].defaultModel; break; }
      }
    }
    var matchKey = keys.find(function (k) { return normProv(k.provider) === provider; });
    if (!provider || !matchKey || !PROVIDER_ENDPOINTS[provider]) {
      appendMsg('assistant', 'Add an API key in Settings -> AI Providers & Vault to chat directly from the browser.');
      btn.disabled = false;
      return;
    }
    var ep = PROVIDER_ENDPOINTS[provider];
    var wireMessages = state.chatHistory.map(function (m) { return { role: m.role === 'user' ? 'user' : 'assistant', content: m.content }; });
    var fetchOpts = ep.kind === 'anthropic'
      ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': matchKey.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: model || ep.defaultModel, max_tokens: 4096, messages: wireMessages }) }
      : { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + matchKey.key }, body: JSON.stringify({ model: model || ep.defaultModel, messages: wireMessages }) };
    fetch(ep.url, fetchOpts).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); }).then(function (res) {
      if (!res.ok) throw new Error((res.data.error && res.data.error.message) || 'Provider request failed');
      var reply = ep.kind === 'anthropic' ? ((res.data.content && res.data.content[0] && res.data.content[0].text) || '') : ((res.data.choices && res.data.choices[0] && res.data.choices[0].message && res.data.choices[0].message.content) || '');
      appendMsg('assistant', reply || 'Empty response');
      var now = Date.now();
      state.chatHistory.push({ role: 'assistant', content: reply, id: 'm_a_' + now, runId: 'web_run_' + now, timestamp: now });
      if (window.goarAccount && window.goarAccount.sync) {
        var msgsDto = state.chatHistory.map(function (m, idx) {
          return { id: m.id || ('m_' + idx), text: m.content, participant: m.role === 'user' ? 'USER' : 'MODEL', status: 'SUCCESS', timestamp: m.timestamp || now, modelName: model, runId: m.runId || ('web_run_' + now), runSequence: idx };
        });
        window.goarAccount.sync.saveChatBundle({ chatId: state.activeChatId || ('web-' + now), title: (state.chatHistory[0].content || 'Web Chat').slice(0, 60), modelId: model, lastUpdated: now, createdAt: state.activeChatCreatedAt || now, runs: [], messages: msgsDto }).catch(function () {});
      }
      track('webchat_send', { label: provider });
    }).catch(function (e) { appendMsg('assistant', 'Error: ' + e.message); }).finally(function () { btn.disabled = false; });
  }
  window.sendChat = function () {
    var input = document.getElementById('chatInput');
    var prompt = input.value.trim();
    if (!prompt) return;
    input.value = '';
    appendMsg('user', prompt);
    var now = Date.now();
    state.chatHistory.push({ role: 'user', content: prompt, id: 'm_u_' + now, runId: 'web_run_' + now, timestamp: now });
    var btn = document.getElementById('sendBtn');
    btn.disabled = true;
    if (state.mode === 'lan') {
      lanApi('/api/chat', { method: 'POST', body: JSON.stringify({ messages: state.chatHistory }) })
        .then(function (d) { var r = d.reply || d.error || 'No response'; appendMsg('assistant', r); state.chatHistory.push({ role: 'assistant', content: r }); })
        .catch(function (e) { appendMsg('assistant', 'Error: ' + e.message); })
        .finally(function () { btn.disabled = false; });
      return;
    }
    sendCloudChat(btn);
  };
  window.handleMicClick = function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return toast('Speech recognition unavailable.');
    var rec = new SR();
    rec.onresult = function (e) { document.getElementById('chatInput').value = e.results[0][0].transcript; };
    rec.start();
  };

  /* Conversations, Apps, Workspace, Browser, Tasks, Settings */
  function renderSidebarHistory(list) {
    var box = document.getElementById('sidebarHistory');
    if (!box) return;
    box.innerHTML = (list || []).length ? list.map(function (c) {
      return '<div class="history-row"><button type="button" class="history-open-btn" onclick="openConversation(\'' + esc(c.id) + '\')">' + esc(c.title || 'Untitled') + '</button></div>';
    }).join('') : '<div class="muted" style="padding:8px;">No chats synced yet.</div>';
  }
  window.filterConversations = function (q) {
    var n = String(q || '').trim().toLowerCase();
    renderSidebarHistory(state.conversations.filter(function (c) { return !n || String(c.title || '').toLowerCase().indexOf(n) !== -1; }));
  };
  window.openConversation = function (id) {
    state.activeChatId = id;
    var p = state.mode === 'lan'
      ? lanApi('/api/conversations/' + encodeURIComponent(id) + '/messages').then(function (d) { return d.messages || []; })
      : window.goarAccount.sync.loadChatBundle(id).then(function (b) {
          return ((b && b.messages) || []).map(function (m) { return { role: String(m.participant || '').toUpperCase() === 'USER' ? 'user' : 'assistant', text: m.text || '' }; });
        });
    p.then(function (msgs) {
      state.chatHistory = [];
      document.getElementById('chatMessages').innerHTML = '';
      msgs.forEach(function (m) { state.chatHistory.push({ role: m.role, content: m.text }); appendMsg(m.role, m.text); });
      window.switchTab('chat');
    }).catch(function (e) { toast(e.message); });
  };

  window.switchAppsSubtab = function (tab) {
    document.querySelectorAll('[data-apphub]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-apphub') === tab); });
    document.getElementById('appsSubtabBuilt').hidden = tab !== 'built';
    document.getElementById('appsSubtabFiles').hidden = tab !== 'files';
    document.getElementById('appsSubtabMedia').hidden = tab !== 'media';
    if (tab === 'built') renderApps(state.apps);
    if (tab === 'files' && state.mode === 'lan') {
      document.getElementById('wsLanHint').hidden = true;
      document.getElementById('wsSplit').hidden = false;
      lanApi('/api/workspace/files').then(function (d) {
        document.getElementById('wsFileList').innerHTML = (d.entries || []).map(function (e) {
          return '<button type="button" class="file-row" onclick="wsOpen(\'' + esc(e.path) + '\')">' + esc(e.name) + '</button>';
        }).join('');
      }).catch(function () {});
    }
  };
  window.wsOpen = function (path) {
    lanApi('/api/workspace/file?path=' + encodeURIComponent(path)).then(function (d) {
      state.wsOpenFile = d.path;
      document.getElementById('wsEditorPath').textContent = d.path;
      var a = document.getElementById('wsEditorArea');
      a.disabled = false; a.value = d.content || '';
      document.getElementById('wsSaveBtn').hidden = false;
    });
  };
  window.wsSaveCurrent = function () {
    lanApi('/api/workspace/file', { method: 'POST', body: JSON.stringify({ path: state.wsOpenFile, content: val('wsEditorArea') }) }).then(function () { toast('Saved'); });
  };

  function renderApps(builds) {
    state.apps = builds || [];
    var grid = document.getElementById('appsGrid');
    var badge = document.getElementById('mediaBadgeCount');
    if (badge) { badge.textContent = String(state.apps.length); badge.hidden = !state.apps.length; }
    grid.innerHTML = state.apps.length ? state.apps.map(function (b) {
      return '<div class="card"><div class="card-title">' + esc(b.title || b.slug) + '</div><div class="muted">' + esc(b.category || 'WEB') + '</div>' +
        '<button type="button" class="btn-primary btn-sm" onclick="openAppPreview(\'' + esc(b.slug) + '\',\'' + esc(b.title || b.slug) + '\')">Open Preview</button></div>';
    }).join('') : '<div class="card muted">No synced apps or games yet.</div>';
  }
  window.openAppPreview = function (slug, title) {
    if (state.mode === 'lan') {
      var base = state.lanBaseUrl.replace(/\/+$/, '');
      document.getElementById('appPreviewTitle').textContent = title;
      document.getElementById('appPreviewFrame').src = base + '/apps/' + encodeURIComponent(slug) + '/index.html?token=' + encodeURIComponent(state.pin);
      document.getElementById('appPreviewModal').hidden = false;
      return;
    }
    window.goarAccount.sync.loadBuildBundle(slug).then(function (bundle) {
      var html = (bundle && bundle.files && (bundle.files['index.html'] || Object.values(bundle.files)[0])) || '';
      document.getElementById('appPreviewTitle').textContent = title;
      document.getElementById('appPreviewFrame').srcdoc = html;
      document.getElementById('appPreviewModal').hidden = false;
    }).catch(function (e) { toast(e.message); });
  };
  window.setPreviewViewport = function (m) {
    document.getElementById('appPreviewStage').classList.toggle('mobile', m === 'mobile');
    document.getElementById('prevDeskBtn').classList.toggle('active', m === 'desktop');
    document.getElementById('prevMobBtn').classList.toggle('active', m === 'mobile');
  };
  window.closeAppPreviewModal = function () { document.getElementById('appPreviewModal').hidden = true; document.getElementById('appPreviewFrame').src = 'about:blank'; };

  window.browserOpen = function (url) { document.getElementById('browserUrlInput').value = url; document.getElementById('studioBrowserFrame').src = url; };
  window.browserGo = function () { var r = val('browserUrlInput').trim(); if (r) window.browserOpen(/^https?:\/\//i.test(r) ? r : 'https://duckduckgo.com/?q=' + encodeURIComponent(r)); };
  window.askGoarAboutBrowserPage = function () { window.switchTab('chat'); document.getElementById('chatInput').value = 'Summarize this page: ' + val('browserUrlInput'); };

  window.loadTasks = function () {
    if (state.mode !== 'lan') return;
    lanApi('/api/tasks').then(function (d) {
      var list = (d.scheduled || []).concat(d.watchtower || []);
      document.getElementById('tasksContent').innerHTML = list.length ? list.map(function (t) {
        return '<div class="card"><div class="panel-head"><div><div class="card-title">' + esc(t.name) + '</div><div class="muted">' + esc(t.cronExpr || 'Manual') + '</div></div>' +
          '<button type="button" class="btn-primary btn-sm" onclick="lanRunTask(\'' + esc(t.id) + '\')">Run Now</button></div></div>';
      }).join('') : '<div class="card muted">No automation tasks on paired device.</div>';
    }).catch(function (e) { toast(e.message); });
  };
  window.lanRunTask = function (id) { lanApi('/api/tasks/' + encodeURIComponent(id) + '/run', { method: 'POST' }).then(function () { toast('Started task on phone'); }); };

  function renderSettingsNav(query) {
    var q = String(query || '').trim().toLowerCase();
    var html = '';
    SETTINGS_GROUPS.forEach(function (g) {
      var items = g.items.filter(function (i) { return !q || i.title.toLowerCase().indexOf(q) !== -1; });
      if (!items.length) return;
      html += '<div><div class="settings-group-title">' + esc(g.title) + '</div><div class="settings-group-stack">' + items.map(function (i) {
        return '<button type="button" class="settings-cat-row ' + (state.settingsCat === i.key ? 'active' : '') + '" onclick="openSettingsCategory(\'' + i.key + '\')">' +
          '<span class="settings-cat-title">' + esc(i.title) + '</span><span class="settings-cat-desc">' + esc(i.desc) + '</span></button>';
      }).join('') + '</div></div>';
    });
    html += '<div><button type="button" class="drawer-section-toggle" onclick="state.advancedExpanded=!state.advancedExpanded;renderSettingsNav(\'\')"><span>ADVANCED SETTINGS</span><span>' + (state.advancedExpanded ? '-' : '+') + '</span></button>';
    if (state.advancedExpanded) {
      html += '<div class="settings-group-stack">' + ADVANCED_ITEMS.map(function (i) {
        return '<button type="button" class="settings-cat-row ' + (state.settingsCat === i.key ? 'active' : '') + '" onclick="openSettingsCategory(\'' + i.key + '\')">' +
          '<span class="settings-cat-title">' + esc(i.title) + '</span><span class="settings-cat-desc">' + esc(i.desc) + '</span></button>';
      }).join('') + '</div>';
    }
    html += '</div>';
    document.getElementById('settingsNavList').innerHTML = html;
  }
  window.filterSettingsNav = renderSettingsNav;
  window.backToSettingsNav = function () { document.querySelector('.settings-shell').classList.remove('detail-open'); };
  window.openSettingsCategory = function (cat) {
    state.settingsCat = cat;
    document.querySelector('.settings-shell').classList.add('detail-open');
    renderSettingsNav(val('settingsSearchInput'));
    var body = document.getElementById('settingsDetailBody');
    document.getElementById('settingsDetailTitle').textContent = cat.toUpperCase();
    if (cat === 'provider') {
      var keys = (state.workspace && state.workspace.keyVault && state.workspace.keyVault.apiKeys) || [];
      body.innerHTML = '<div class="card"><h3>Encrypted Vault (AES-256-GCM)</h3><div class="btn-row">' +
        '<select id="vaultProvider"><option>OpenAI</option><option>Open Router</option><option>Gemini</option><option>DeepSeek</option><option>Groq</option><option>Mistral AI</option><option>Anthropic</option><option>xAI</option><option>NVIDIA</option></select>' +
        '<input id="vaultApiKey" type="password" placeholder="Paste API key to encrypt & sync" style="flex:1;min-width:180px;" />' +
        '<button type="button" class="btn-primary btn-sm" onclick="addVaultApiKey()">Save Key</button></div></div>' +
        '<div class="card"><h3>Synced Keys</h3>' + (keys.length ? keys.map(function (k, i) {
          return '<div class="table-row"><span class="mono">' + esc(k.provider) + ' - ' + esc(maskKey(k.key)) + '</span><button type="button" class="btn-secondary btn-sm btn-danger" onclick="removeVaultApiKey(' + i + ')">Remove</button></div>';
        }).join('') : '<span class="muted">Sign in to decrypt your key vault.</span>') + '</div>';
    } else if (cat === 'mcp') {
      var mcps = (state.workspace && state.workspace.settings && state.workspace.settings.mcpServers) || [];
      body.innerHTML = '<div class="card"><h3>Synced MCP Servers</h3>' + (mcps.length ? mcps.map(function (m) {
        return '<div class="table-row"><span><strong>' + esc(m.name || m.id) + '</strong><br><span class="mono muted">' + esc(m.url || '') + '</span></span><span class="pill">' + (m.enabled === false ? 'Off' : 'Active') + '</span></div>';
      }).join('') : '<span class="muted">No MCP servers synced yet.</span>') + '</div>';
    } else if (cat === 'usage') {
      var rows = (state.workspace && state.workspace.settings && state.workspace.settings.usageStats) || [];
      body.innerHTML = '<div class="card"><h3>Model Token Usage</h3>' + (rows.length ? rows.map(function (r) {
        return '<div class="table-row"><span class="mono">' + esc(r.modelId) + '</span><span class="mono muted">' + (Number(r.inputTokens || 0) + Number(r.outputTokens || 0)).toLocaleString() + ' tok</span></div>';
      }).join('') : '<span class="muted">No usage stats recorded yet.</span>') + '</div>';
    } else if (cat === 'appearance') {
      body.innerHTML = '<div class="card"><div class="btn-row"><button type="button" class="btn-secondary" onclick="applyThemeMode(\'LIGHT\')">Light Paper</button><button type="button" class="btn-secondary" onclick="applyThemeMode(\'DARK\')">Obsidian Dark</button></div></div>';
    } else if (cat === 'about') {
      body.innerHTML = '<div class="card"><h3>Goar Studio Web App</h3><div class="btn-row">' +
        '<a class="btn-secondary btn-sm" style="text-decoration:none;" href="privacy.html">Privacy Policy</a>' +
        '<a class="btn-secondary btn-sm" style="text-decoration:none;" href="terms.html">Terms</a>' +
        '<a class="btn-secondary btn-sm" style="text-decoration:none;" href="data-protection.html">Data Protection</a>' +
        '<a class="btn-secondary btn-sm" style="text-decoration:none;" href="licenses.html">Licenses</a></div></div>';
    } else {
      body.innerHTML = '<div class="card muted">Switch to LAN Pair mode to control this live Android device subsystem directly.</div>';
    }
  };
  window.addVaultApiKey = function () {
    var prov = val('vaultProvider'), rawKey = val('vaultApiKey').trim();
    if (!rawKey) return toast('Paste an API key first.');
    window.goarAccount.sync.saveKeyVault(function (cur) {
      var list = Array.isArray(cur.apiKeys) ? cur.apiKeys.slice() : [];
      list.push({ id: 'web_' + Date.now(), name: prov + ' (Web)', key: rawKey, provider: prov });
      return { apiKeys: list };
    }).then(function () { toast('Encrypted and synced.'); window.refreshWorkspace(); }).catch(function (e) { toast(e.message); });
  };
  window.removeVaultApiKey = function (idx) {
    window.goarAccount.sync.saveKeyVault(function (cur) {
      var list = Array.isArray(cur.apiKeys) ? cur.apiKeys.slice() : [];
      list.splice(idx, 1);
      return { apiKeys: list };
    }).then(window.refreshWorkspace);
  };

  window.refreshWorkspace = function () {
    if (state.mode === 'lan') {
      setStatus('Connecting', '');
      lanApi('/api/status').then(function (data) {
        setStatus('LAN Online', 'online');
        state.workspace = data;
        populateModelSelect();
        return Promise.all([lanApi('/api/conversations'), lanApi('/api/apps')]);
      }).then(function (res) {
        state.conversations = res[0].conversations || [];
        renderSidebarHistory(state.conversations);
        renderApps(res[1].apps || []);
      }).catch(function () { setStatus('LAN Offline', 'offline'); });
      return;
    }
    if (!window.goarAccount || !window.goarAccount.getUser()) { setStatus('Sign in', ''); return; }
    setStatus('Syncing', '');
    window.goarAccount.sync.pullWorkspace().then(function (ws) {
      state.workspace = ws;
      state.conversations = ws.chats || [];
      setStatus('Synced E2EE', 'online');
      renderSidebarHistory(state.conversations);
      renderApps(ws.builds || []);
      populateModelSelect();
    }).catch(function () { setStatus('Sync Error', 'offline'); });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var urlEl = document.getElementById('lanBaseUrl');
    var pinEl = document.getElementById('pinInput');
    if (urlEl) urlEl.value = state.lanBaseUrl;
    if (pinEl) pinEl.value = state.pin;
    document.getElementById('chatInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); window.sendChat(); }
    });
    renderModeUi();
    renderStarterStrip();
    updateTopBarChrome();
    var t = setInterval(function () {
      if (window.goarAccount && window.goarAccount.subscribe) {
        clearInterval(t);
        window.refreshWorkspace();
        window.goarAccount.subscribe(function () { if (state.mode === 'cloud') window.refreshWorkspace(); });
      }
    }, 150);
  });
})();
