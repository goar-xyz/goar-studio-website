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
    briefSiteKind: 'website',
    briefGameDim: '2D',
    wsOpenFile: '',
    isSending: false,
    streamAbort: null
  };

  var GATEWAY_BASE = 'https://api.goar.app/v1';
  var AUX_GATEWAY_URL = 'https://api.kilo.ai/api/gateway/chat/completions';
  var GOAR_MODES = [
    { value: 'goar::goar-fast', label: 'Goar Fast' },
    { value: 'goar::goar-think', label: 'Goar Think' },
    { value: 'goar::goar-builder', label: 'Goar Builder' }
  ];
  var OFFICIAL_GOAR_AGENTS = [
    { id: 'bot_goar_prime', name: 'Goar', handle: 'goar', title: 'Everyday AI Assistant', desc: 'Fast, clear answers, writing, planning, and everyday help.', model: 'goar::goar-fast', prompt: 'You are Goar, flagship everyday AI assistant for Goar Studio. Deliver clear, accurate, consumer-friendly answers.' },
    { id: 'bot_architect', name: 'Website & Store Builder', handle: 'architect', title: 'Websites & Online Stores', desc: 'Designs and builds complete websites, landing pages, and online stores.', model: 'goar::goar-builder', prompt: 'You are Website & Store Builder. Produce complete, responsive HTML/CSS/JS websites and online storefronts with zero placeholders.' },
    { id: 'bot_arcade', name: 'Game Creator', handle: 'arcade', title: '2D & 3D Touch Games', desc: 'Creates playable 2D arcade and 3D WebGL games ready to play.', model: 'goar::goar-builder', prompt: 'You are Game Creator. Build complete, playable 2D HTML5 Canvas and 3D WebGL games with smooth controls and score HUDs.' },
    { id: 'bot_atlas', name: 'Deep Researcher', handle: 'atlas', title: 'Cited Live Web Research', desc: 'Verifies facts across multiple sources and writes clear briefings.', model: 'goar::goar-think', prompt: 'You are Deep Researcher. Provide structured, thorough, well-reasoned research briefings.' },
    { id: 'bot_muse', name: 'Creative Studio', handle: 'muse', title: 'Images, Logos & Media', desc: 'Crafts brand direction, visual prompts, copy, and creative concepts.', model: 'goar::goar-fast', prompt: 'You are Creative Studio, creative director and media specialist for Goar Studio.' },
    { id: 'bot_aegis', name: 'Code & Automation', handle: 'aegis', title: 'Full-Stack Dev & Automations', desc: 'Writes production software, scripts, and automation workflows.', model: 'goar::goar-builder', prompt: 'You are Code & Automation, principal full-stack software and automation engineer.' }
  ];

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
    { id: 'build_website', label: 'Build Website', kicker: 'WEBSITES & ONLINE STORES', title: 'Choose Website or Online Store', sub: 'Describe your brand, products, or page and Goar builds it.' },
    { id: 'build_game', label: 'Build Game', kicker: 'GAME CREATOR', title: 'Choose 2D or 3D game', sub: 'Select 2D arcade or 3D touch game.' },
    { id: 'build_app', label: 'Build App', kicker: 'APP BUILDER', title: 'Describe your app or tool', sub: 'Goar plans the layout and generates live UI.' },
    { id: 'deep_research', label: 'Research', kicker: 'DEEP RESEARCH', title: 'What should Goar investigate?', sub: 'Clear briefings with live citations.' },
    { id: 'connect_automate', label: 'Connect Apps', kicker: 'CONNECTED APPS', title: 'Connect an external service', sub: 'Sync connected apps across web and Android.' },
    { id: 'create_media', label: 'Create Media', kicker: 'CREATIVE STUDIO', title: 'Generate images, video, or audio', sub: 'Routes to connected models or Offline Image Studio.' }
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
    { key: 'sandbox', title: 'Code & File Workspace', desc: 'On-device workspace & developer packs (LAN)' },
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
  window.applyThemeMode(savedTheme === 'dark' ? 'dark' : 'light');
  if (location.search.indexOf('billing=success') !== -1) {
    setTimeout(function () { toast('Payment complete - your Goar Token Wallet is synced.'); }, 400);
    try { history.replaceState(null, '', location.pathname); } catch (_) {}
  }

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
    if (id === 'browser') { var fr = document.getElementById('studioBrowserFrame'); if (fr && !fr.src) window.browserOpen('https://goar.app'); }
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
  window.pickWebSiteKind = function (kind) { state.briefSiteKind = kind; window.openStarterBrief('build_website'); };
  window.openStarterBrief = function (id) {
    var f = STARTER_FLOWS.find(function (x) { return x.id === id; });
    if (!f) return;
    state.activeFlow = f;
    document.getElementById('starterPromptsWrap').hidden = true;
    var box = document.getElementById('starterBriefCard');
    var siteToggle = f.id === 'build_website'
      ? '<div class="btn-row"><button type="button" class="seg-chip ' + (state.briefSiteKind !== 'store' ? 'active' : '') + '" onclick="pickWebSiteKind(\'website\')">Website / Landing Page</button>' +
        '<button type="button" class="seg-chip ' + (state.briefSiteKind === 'store' ? 'active' : '') + '" onclick="pickWebSiteKind(\'store\')">Online Store + Checkout</button></div>'
      : '';
    box.innerHTML = '<div class="panel-head"><span class="brief-kicker">' + esc(f.kicker) + '</span><button type="button" class="icon-plain" onclick="dismissStarterBrief()">Close</button></div>' +
      '<div><strong>' + esc(f.title) + '</strong><div class="muted">' + esc(f.sub) + '</div></div>' +
      siteToggle +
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
    var prefix = (f.id === 'build_website' && state.briefSiteKind === 'store') ? 'Build Online Store + Checkout' : f.label;
    document.getElementById('chatInput').value = prefix + ': ' + (notes || 'Build something clean and production-ready.');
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

  function createStreamBubble() {
    var log = document.getElementById('chatMessages');
    var w = document.getElementById('chatWelcome');
    if (w) w.remove();
    var el = document.createElement('div');
    el.className = 'msg assistant';
    var body = document.createElement('div');
    body.style.whiteSpace = 'pre-wrap';
    el.appendChild(body);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    document.getElementById('starterPromptsWrap').hidden = true;
    updateTopBarChrome();
    return { el: el, body: body, log: log };
  }
  function setSendUi(sending) {
    state.isSending = sending;
    var btn = document.getElementById('sendBtn');
    if (btn) btn.title = sending ? 'Stop' : 'Send';
    if (!sending) state.streamAbort = null;
  }
  function persistWebChatTurn(modelId) {
    if (!(window.goarAccount && window.goarAccount.sync && window.goarAccount.getUser())) return;
    var now = Date.now();
    var msgsDto = state.chatHistory.map(function (m, idx) {
      return { id: m.id || ('m_' + idx), text: m.content, participant: m.role === 'user' ? 'USER' : 'MODEL', status: 'SUCCESS', timestamp: m.timestamp || now, modelName: modelId, runId: m.runId || ('web_run_' + now), runSequence: idx };
    });
    window.goarAccount.sync.saveChatBundle({ chatId: state.activeChatId || ('web-' + now), title: (state.chatHistory[0] && state.chatHistory[0].content || 'Web Chat').slice(0, 60), modelId: modelId, lastUpdated: now, createdAt: state.activeChatCreatedAt || now, runs: [], messages: msgsDto }).catch(function () {});
  }
  function streamOpenAiSse(url, headers, bodyObj, modelLabel, fallbackReq) {
    var abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.streamAbort = abortCtrl;
    setSendUi(true);
    var bubble = createStreamBubble();
    bubble.body.textContent = '...';
    var accumulated = '';
    function runFetch(targetUrl, targetHeaders, targetBody, canFallback) {
      return fetch(targetUrl, {
        method: 'POST',
        headers: targetHeaders,
        body: JSON.stringify(targetBody),
        signal: abortCtrl ? abortCtrl.signal : undefined
      }).then(function (resp) {
        if (resp.status === 402) {
          return resp.json().catch(function () { return {}; }).then(function (d) {
            var reason = (d.error && d.error.message) || 'You reached today\'s Goar Token limit.';
            bubble.body.textContent = reason;
            window.openUpgradeModal(reason);
            throw new Error('quota_exceeded');
          });
        }
        if (canFallback && fallbackReq && (resp.status === 404 || resp.status === 502 || resp.status === 503 || resp.status === 504)) {
          return runFetch(fallbackReq.url, fallbackReq.headers, fallbackReq.body, false);
        }
        if (!resp.ok) {
          return resp.json().catch(function () { return {}; }).then(function (d) {
            throw new Error((d.error && d.error.message) || d.error || ('HTTP ' + resp.status));
          });
        }
        var ctype = resp.headers.get('content-type') || '';
        if (ctype.indexOf('text/event-stream') === -1 || !resp.body || !resp.body.getReader) {
          return resp.json().then(function (data) {
            var reply = data.reply || (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || data.error || 'Empty response';
            bubble.body.textContent = reply;
            var now = Date.now();
            state.chatHistory.push({ role: 'assistant', content: reply, id: 'm_a_' + now, runId: 'web_run_' + now, timestamp: now });
            if (String(modelLabel || '').indexOf('goar-') === 0) recordLocalWebTokens(modelLabel, Math.ceil((JSON.stringify(targetBody.messages).length + reply.length) / 4));
            persistWebChatTurn(modelLabel);
          });
        }
        var reader = resp.body.getReader();
        var decoder = new TextDecoder('utf-8');
        var buffer = '';
        function pump() {
          return reader.read().then(function (chunk) {
            if (chunk.done) {
              var now = Date.now();
              bubble.body.textContent = accumulated || 'Empty response';
              state.chatHistory.push({ role: 'assistant', content: accumulated, id: 'm_a_' + now, runId: 'web_run_' + now, timestamp: now });
              if (String(modelLabel || '').indexOf('goar-') === 0) recordLocalWebTokens(modelLabel, Math.ceil((JSON.stringify(targetBody.messages).length + accumulated.length) / 4));
              persistWebChatTurn(modelLabel);
              return;
            }
            buffer += decoder.decode(chunk.value, { stream: true });
            var lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || '';
            lines.forEach(function (line) {
              if (line.indexOf('data:') !== 0) return;
              var dataStr = line.slice(5).trim();
              if (!dataStr || dataStr === '[DONE]') return;
              try {
                var obj = JSON.parse(dataStr);
                var delta = obj.choices && obj.choices[0] && obj.choices[0].delta && obj.choices[0].delta.content;
                if (delta) {
                  accumulated += delta;
                  bubble.body.textContent = accumulated;
                  bubble.log.scrollTop = bubble.log.scrollHeight;
                }
              } catch (_) {}
            });
            return pump();
          });
        }
        return pump();
      });
    }
    return runFetch(url, headers, bodyObj, true).catch(function (e) {
      if (e && e.message === 'quota_exceeded') return;
      if (e && e.name === 'AbortError') {
        if (accumulated) {
          var now = Date.now();
          state.chatHistory.push({ role: 'assistant', content: accumulated, id: 'm_a_' + now, runId: 'web_run_' + now, timestamp: now });
        }
        return;
      }
      bubble.body.textContent = 'Error: ' + e.message;
    }).finally(function () {
      setSendUi(false);
    });
  }

  function utcDayStr() { return new Date().toISOString().slice(0, 10); }
  function formatCompactTok(n) {
    var v = Math.max(0, Number(n || 0));
    if (v >= 1000000) return (v % 1000000 === 0 ? (v / 1000000) : (v / 1000000).toFixed(1)) + 'M';
    if (v >= 1000) return Math.round(v / 1000) + 'K';
    return String(v);
  }
  function getEffectiveWebWallet() {
    var ent = (state.workspace && state.workspace.entitlement) || {};
    var uid = (window.goarAccount && window.goarAccount.getUser && window.goarAccount.getUser() && window.goarAccount.getUser().uid) || 'anon';
    var key = 'goar_web_wallet_' + uid;
    var local = {};
    try { local = JSON.parse(localStorage.getItem(key) || '{}'); } catch (_) {}
    var today = utcDayStr();
    var localUsed = local.day === today ? Number(local.used || 0) : 0;
    var serverUsed = Number(ent.tokensUsedToday || 0);
    var limit = Number(ent.dailyTokenAllowance || ent.dailyTokenLimit || 50000);
    var credits = Number(ent.creditBalanceTokens || 0);
    var used = Math.max(serverUsed, localUsed);
    var avail = Math.max(0, limit - used) + Math.max(0, credits);
    return { key: key, today: today, label: ent.planLabel || ent.plan || 'Free', used: used, limit: limit, credits: credits, avail: avail };
  }
  function recordLocalWebTokens(modelName, rawTokens) {
    var w = getEffectiveWebWallet();
    var mult = (modelName.indexOf('think') !== -1 || modelName.indexOf('builder') !== -1) ? 4 : 1;
    var nextUsed = w.used + Math.max(16, Number(rawTokens || 0)) * mult;
    try { localStorage.setItem(w.key, JSON.stringify({ day: w.today, used: nextUsed })); } catch (_) {}
    refreshTopBarWalletPill();
  }
  function refreshTopBarWalletPill() {
    var pill = document.getElementById('webTokenWalletPill');
    var lbl = document.getElementById('webTokenWalletLabel');
    if (!pill || !lbl) return;
    var signedIn = Boolean(window.goarAccount && window.goarAccount.getUser && window.goarAccount.getUser());
    pill.hidden = !signedIn;
    if (signedIn) {
      var w = getEffectiveWebWallet();
      lbl.textContent = formatCompactTok(w.avail) + ' tok';
    }
  }

  window.openAgentsModal = function () {
    var modal = document.getElementById('agentsModal');
    var body = document.getElementById('agentsModalBody');
    if (!modal || !body) return;
    var custom = [];
    try { custom = JSON.parse(localStorage.getItem('goar_web_custom_agents_v1') || '[]'); } catch (_) {}
    var all = OFFICIAL_GOAR_AGENTS.concat(custom);
    body.innerHTML = all.map(function (a) {
      return '<div class="card" style="padding:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
        '<div><strong>' + esc(a.name) + '</strong> <span class="mono muted">@' + esc(a.handle) + '</span><div class="muted" style="font-size:12px;">' + esc(a.desc || a.title) + '</div></div>' +
        '<button type="button" class="btn-primary btn-sm" onclick="selectWebAgent(\'' + esc(a.handle) + '\')">Chat</button></div>';
    }).join('') +
      '<div class="card" style="padding:12px;margin-top:4px;"><strong>Create Custom Agent</strong>' +
      '<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">' +
      '<input id="webNewAgentName" placeholder="Agent name (e.g. Brand Copywriter)" />' +
      '<input id="webNewAgentPrompt" placeholder="How should this agent help you?" />' +
      '<button type="button" class="btn-secondary btn-sm" onclick="saveWebCustomAgent()">Save &amp; Start Chat</button></div></div>';
    modal.hidden = false;
  };
  window.closeAgentsModal = function () {
    var modal = document.getElementById('agentsModal');
    if (modal) modal.hidden = true;
  };
  window.selectWebAgent = function (handle) {
    var custom = [];
    try { custom = JSON.parse(localStorage.getItem('goar_web_custom_agents_v1') || '[]'); } catch (_) {}
    var found = OFFICIAL_GOAR_AGENTS.concat(custom).find(function (x) { return x.handle === handle; });
    if (!found) return;
    state.activeAgent = found;
    var pill = document.getElementById('webAgentPillLabel');
    if (pill) pill.textContent = 'Agent: ' + found.name;
    if (found.model && document.getElementById('modelSelect')) {
      var modeObj = GOAR_MODES.find(function (m) { return m.value === found.model; });
      if (modeObj) window.pickWebModel(modeObj.value, modeObj.label);
    }
    var inp = document.getElementById('chatInput');
    if (inp) inp.placeholder = 'Message ' + found.name + '...';
    window.closeAgentsModal();
    window.switchTab('chat');
  };
  window.saveWebCustomAgent = function () {
    var name = val('webNewAgentName').trim();
    var prompt = val('webNewAgentPrompt').trim();
    if (!name) return toast('Enter an agent name.');
    var handle = name.toLowerCase().replace(/[^a-z0-9_-]/g, '_').replace(/^_+|_+$/g, '') || ('agent_' + Date.now());
    var custom = [];
    try { custom = JSON.parse(localStorage.getItem('goar_web_custom_agents_v1') || '[]'); } catch (_) {}
    custom.push({ id: 'custom_' + Date.now(), name: name, handle: handle, title: 'Custom Assistant', desc: prompt || ('Custom assistant: ' + name), model: 'goar::goar-fast', prompt: prompt || ('You are ' + name + ', a helpful specialist assistant.') });
    localStorage.setItem('goar_web_custom_agents_v1', JSON.stringify(custom));
    window.selectWebAgent(handle);
  };

  window.openUpgradeModal = function (reason) {
    var modal = document.getElementById('upgradeModal');
    var box = document.getElementById('upgradeReasonBox');
    var cur = document.getElementById('upgradeCurrentPlan');
    if (box) {
      box.hidden = !reason;
      box.textContent = reason || '';
    }
    if (cur) {
      var w = getEffectiveWebWallet();
      cur.textContent = 'Current plan: ' + w.label + ' (' + formatCompactTok(w.avail) + ' tokens available, ' + formatCompactTok(w.used) + ' / ' + formatCompactTok(w.limit) + ' used today)';
    }
    if (modal) modal.hidden = false;
  };
  window.closeUpgradeModal = function () {
    var modal = document.getElementById('upgradeModal');
    if (modal) modal.hidden = true;
  };
  window.startStripeCheckout = function (productId) {
    if (!(window.goarAccount && window.goarAccount.getUser && window.goarAccount.getUser())) {
      toast('Sign in first to upgrade your Goar account.');
      return;
    }
    var currentUser = window.goarAccount.getUser();
    window.goarAccount.getIdToken(false).then(function (idToken) {
      if (!idToken) throw new Error('Unable to verify session.');
      return fetch(GATEWAY_BASE + '/billing/stripe/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + idToken,
          'X-Goar-Client': 'web'
        },
        body: JSON.stringify({
          productId: productId,
          appUserId: currentUser.uid,
          billingProvider: 'stripe',
          successUrl: location.origin + '/chat?billing=success&product=' + encodeURIComponent(productId),
          cancelUrl: location.origin + '/chat?billing=cancel'
        })
      });
    }).then(function (r) {
      return r.json().then(function (d) { if (!r.ok) throw new Error((d.error && d.error.message) || 'Checkout unavailable'); return d; });
    }).then(function (d) {
      if (d.url) location.href = d.url;
    }).catch(function (e) {
      toast(e.message);
    });
  };

  function populateModelSelect() {
    var sel = document.getElementById('modelSelect');
    var list = document.getElementById('modelPickerList');
    var lbl = document.getElementById('modelPillLabel');
    var options = [];
    if (state.mode === 'cloud') {
      GOAR_MODES.forEach(function (g) { options.push(g); });
      if (state.workspace) {
        ((state.workspace.keyVault && state.workspace.keyVault.apiKeys) || []).forEach(function (entry) {
          var p = normProv(entry.provider);
          if (PROVIDER_ENDPOINTS[p]) options.push({ value: p + '::' + PROVIDER_ENDPOINTS[p].defaultModel, label: entry.provider + ' - ' + PROVIDER_ENDPOINTS[p].defaultModel });
        });
      }
    } else if (state.mode === 'lan' && state.workspace && state.workspace.enabledModels) {
      GOAR_MODES.forEach(function (g) { options.push({ value: 'Goar:' + g.value.split('::')[1], label: g.label }); });
      state.workspace.enabledModels.forEach(function (m) {
        if (!options.some(function (o) { return o.value === m; })) options.push({ value: m, label: m });
      });
    }
    if (!options.length) {
      GOAR_MODES.forEach(function (g) { options.push(g); });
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

  /* Send Chat (Managed Goar Gateway SSE, Cloud E2EE BYOK SSE, or LAN Pair SSE) */
  function sendCloudChat() {
    var chosen = val('modelSelect') || 'goar::goar-fast';
    var wireMessages = [];
    if (state.activeAgent && state.activeAgent.prompt) {
      wireMessages.push({ role: 'system', content: state.activeAgent.prompt });
    }
    state.chatHistory.forEach(function (m) {
      wireMessages.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content });
    });
    if (chosen.indexOf('goar::') === 0) {
      var targetGoarModel = chosen.split('::')[1] || 'goar-fast';
      if (!(window.goarAccount && window.goarAccount.getUser && window.goarAccount.getUser())) {
        appendMsg('assistant', 'Sign in with your Goar account to chat with ' + targetGoarModel + ' with zero API keys.');
        return;
      }
      var wallet = getEffectiveWebWallet();
      if (wallet.avail <= 0) {
        var outMsg = 'You used today\'s 50K Free Goar Tokens. Grab a Token Pack (from $2.99, never expires) or upgrade to Goar Plus.';
        appendMsg('assistant', outMsg);
        window.openUpgradeModal(outMsg);
        return;
      }
      var auxModel = targetGoarModel.indexOf('builder') !== -1
        ? 'nvidia/nemotron-3.5-super-vl:free'
        : targetGoarModel.indexOf('think') !== -1
          ? 'nvidia/nemotron-3-ultra-550b-a55b:free'
          : 'nvidia/nemotron-3.5-lightning:free';
      window.goarAccount.getIdToken(false).then(function (idToken) {
        if (!idToken) throw new Error('Sign in required.');
        return streamOpenAiSse(
          GATEWAY_BASE + '/chat/completions',
          { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken, 'X-Goar-Client': 'web' },
          { model: targetGoarModel, messages: wireMessages, stream: true },
          targetGoarModel,
          {
            url: AUX_GATEWAY_URL,
            headers: { 'Content-Type': 'application/json', 'X-Title': 'Goar' },
            body: { model: auxModel, messages: wireMessages, stream: true }
          }
        );
      }).catch(function (e) { appendMsg('assistant', 'Error: ' + e.message); });
      track('webchat_send', { label: 'goar_managed' });
      return;
    }

    var keys = (state.workspace && state.workspace.keyVault && state.workspace.keyVault.apiKeys) || [];
    var provider = '', model = '';
    if (chosen.indexOf('::') !== -1) {
      var parts = chosen.split('::');
      provider = normProv(parts[0]);
      model = parts[1];
    }
    var matchKey = keys.find(function (k) { return normProv(k.provider) === provider; });
    if (!provider || !matchKey || !PROVIDER_ENDPOINTS[provider]) {
      window.openUpgradeModal('Select Goar Fast or add an API key in Settings -> AI Providers & Vault.');
      return;
    }
    var ep = PROVIDER_ENDPOINTS[provider];
    if (ep.kind === 'anthropic') {
      setSendUi(true);
      fetch(ep.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': matchKey.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: model || ep.defaultModel, max_tokens: 4096, messages: wireMessages })
      }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); }).then(function (res) {
        if (!res.ok) throw new Error((res.data.error && res.data.error.message) || 'Provider request failed');
        var reply = (res.data.content && res.data.content[0] && res.data.content[0].text) || '';
        appendMsg('assistant', reply || 'Empty response');
        var now = Date.now();
        state.chatHistory.push({ role: 'assistant', content: reply, id: 'm_a_' + now, runId: 'web_run_' + now, timestamp: now });
        persistWebChatTurn(model || ep.defaultModel);
      }).catch(function (e) { appendMsg('assistant', 'Error: ' + e.message); }).finally(function () { setSendUi(false); });
      return;
    }
    streamOpenAiSse(
      ep.url,
      { 'Content-Type': 'application/json', Authorization: 'Bearer ' + matchKey.key },
      { model: model || ep.defaultModel, messages: wireMessages, stream: true },
      model || ep.defaultModel
    );
    track('webchat_send', { label: provider });
  }
  window.sendChat = function () {
    if (state.isSending) {
      if (state.streamAbort) state.streamAbort.abort();
      return;
    }
    var input = document.getElementById('chatInput');
    var prompt = input.value.trim();
    if (!prompt) return;
    input.value = '';
    appendMsg('user', prompt);
    var now = Date.now();
    state.chatHistory.push({ role: 'user', content: prompt, id: 'm_u_' + now, runId: 'web_run_' + now, timestamp: now });
    if (state.mode === 'lan') {
      var base = String(state.lanBaseUrl || '').replace(/\/+$/, '');
      streamOpenAiSse(
        base + '/api/chat',
        { 'Content-Type': 'application/json', 'X-Goar-Token': state.pin },
        { model: val('modelSelect') || '', messages: state.chatHistory, stream: true },
        val('modelSelect') || 'lan'
      );
      return;
    }
    sendCloudChat();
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
      body.innerHTML = '<div class="card"><h3>Google AI Studio &amp; Encrypted Key Vault (AES-256-GCM)</h3><div class="btn-row">' +
        '<select id="vaultProvider"><option value="Gemini">Google AI Studio (Gemini)</option><option value="OpenAI">OpenAI</option><option value="Open Router">Open Router</option><option value="Anthropic">Anthropic</option><option value="DeepSeek">DeepSeek</option><option value="Groq">Groq</option><option value="Mistral AI">Mistral AI</option><option value="xAI">xAI</option><option value="NVIDIA">NVIDIA</option></select>' +
        '<input id="vaultApiKey" type="password" placeholder="Paste API key to encrypt &amp; sync" style="flex:1;min-width:180px;" />' +
        '<button type="button" class="btn-primary btn-sm" onclick="addVaultApiKey()">Save Key</button>' +
        '<a class="btn-secondary btn-sm" style="text-decoration:none;" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Get Google AI Studio Key</a></div></div>' +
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
      var badge = document.getElementById('webPlanBadge');
      if (badge && ws.entitlement) {
        badge.textContent = ws.entitlement.planLabel || ws.entitlement.plan || 'Free';
      }
      refreshTopBarWalletPill();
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
