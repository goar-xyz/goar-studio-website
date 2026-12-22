/* ============================================================================
 * GOAR STUDIO — UNIFIED WEB APP CONTROLLER (goarxyz.com/chat)
 * Dual mode:
 *   1. Cloud E2EE Mode: decrypts & syncs chats, settings, API keys, MCP servers,
 *      usage stats, and built apps via window.goarAccount.sync (Firestore AES-256-GCM).
 *   2. LAN Pair Mode: connects directly to the Android Companion WebUI server
 *      via base URL + 6-digit pairing PIN.
 * ============================================================================ */

(function () {
  var state = {
    mode: localStorage.getItem('goar_webchat_mode') || 'cloud',
    lanBaseUrl: localStorage.getItem('goar_webchat_lan_url') || '',
    pin: localStorage.getItem('goar_webui_token') || '',
    workspace: null,
    activeChatId: null,
    activeChatCreatedAt: null,
    chatHistory: [],
    conversations: [],
    selectedMessages: [],
    selectedTitle: '',
    selectedCreatedAt: null
  };

  var tabTitles = {
    chat: 'Chat',
    apps: 'App Screen',
    history: 'History',
    phone: 'Phone SDK',
    usage: 'Usage & Storage',
    vault: 'Encrypted Vault'
  };

  function normProv(p) {
    return String(p || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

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

  function track(eventName, details) {
    if (window.goarAnalytics && typeof window.goarAnalytics.track === 'function') {
      window.goarAnalytics.track(eventName, details || {});
    }
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function maskKey(k) {
    var s = String(k || '');
    if (s.length <= 8) return '****';
    return s.slice(0, 4) + '...' + s.slice(-4);
  }

  function formatBytes(bytes) {
    var b = Number(bytes || 0);
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
  }

  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(function () { el.style.display = 'none'; }, 3000);
  }

  function setStatus(label, statusClass) {
    var el = document.getElementById('statHealth');
    var dot = document.getElementById('statusDot');
    if (el) el.textContent = label;
    if (dot) {
      dot.classList.remove('online', 'offline');
      if (statusClass) dot.classList.add(statusClass);
    }
  }

  function lanApi(path, opts) {
    var base = String(state.lanBaseUrl || '').replace(/\/+$/, '');
    if (!base) return Promise.reject(new Error('Set your Android LAN URL first.'));
    var options = opts || {};
    var headers = Object.assign({}, options.headers || {}, { 'X-Goar-Token': state.pin });
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    return fetch(base + path, Object.assign({}, options, { headers: headers })).then(function (res) {
      if (res.status === 401) throw new Error('Invalid 6-digit PIN.');
      return res.json();
    });
  }

  function renderModeUi() {
    var cloudBtn = document.getElementById('modeCloudBtn');
    var lanBtn = document.getElementById('modeLanBtn');
    var lanControls = document.getElementById('lanPairControls');
    var modeSubtitle = document.getElementById('modeSubtitle');
    var statMode = document.getElementById('statMode');
    if (cloudBtn) cloudBtn.classList.toggle('active', state.mode === 'cloud');
    if (lanBtn) lanBtn.classList.toggle('active', state.mode === 'lan');
    if (lanControls) lanControls.hidden = state.mode !== 'lan';
    if (modeSubtitle) modeSubtitle.textContent = state.mode === 'cloud' ? 'Cloud Sync' : 'LAN Pair';
    if (statMode) statMode.textContent = state.mode === 'cloud' ? 'Cloud E2EE' : 'LAN Companion';
  }

  window.setMode = function (mode) {
    state.mode = mode === 'lan' ? 'lan' : 'cloud';
    localStorage.setItem('goar_webchat_mode', state.mode);
    renderModeUi();
    track('webchat_mode_switch', { label: state.mode });
    window.refreshWorkspace();
  };

  window.saveLanPairing = function () {
    var urlEl = document.getElementById('lanBaseUrl');
    var pinEl = document.getElementById('pinInput');
    state.lanBaseUrl = (urlEl && urlEl.value || '').trim();
    state.pin = (pinEl && pinEl.value || '').trim();
    localStorage.setItem('goar_webchat_lan_url', state.lanBaseUrl);
    localStorage.setItem('goar_webui_token', state.pin);
    window.refreshWorkspace();
  };

  window.toggleTheme = function () {
    var cur = document.documentElement.getAttribute('data-theme') || 'dark';
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('goar_webui_theme', next);
  };

  window.switchTab = function (id, btn) {
    document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
    document.querySelectorAll('.nav-item').forEach(function (n) { n.classList.remove('active'); });
    var target = document.getElementById('panel-' + id);
    if (target) target.classList.add('active');
    if (btn) btn.classList.add('active');
    else {
      var match = document.querySelector('.nav-item[data-tab="' + id + '"]');
      if (match) match.classList.add('active');
    }
    var titleEl = document.getElementById('activeViewTitle');
    if (titleEl) titleEl.textContent = tabTitles[id] || 'Goar Studio';
    if (id === 'vault') renderVaultPanel();
  };

  function appendMsg(role, text) {
    var log = document.getElementById('chatMessages');
    if (!log) return;
    var welcome = document.getElementById('chatWelcome');
    if (welcome) welcome.remove();
    var el = document.createElement('div');
    el.className = 'msg ' + role;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  window.startNewChat = function () {
    state.activeChatId = 'web-' + Date.now();
    state.activeChatCreatedAt = Date.now();
    state.chatHistory = [];
    var container = document.getElementById('chatMessages');
    if (container) {
      container.innerHTML =
        '<div id="chatWelcome">' +
        '<div class="welcome-mark"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5,2h9l5.5,5.5v3.5h-4v-2l-3,-3h-6l-3,3v6l3,3h6l3,-3v-2h-5v-3.5h9v7l-5.5,5.5h-9L2,16.5v-9L7.5,2z"/></svg></div>' +
        '<h1>It all starts with an idea.</h1>' +
        '<p>Ready for a new conversation synced end-to-end with your Goar Studio account.</p>' +
        '</div>';
    }
    window.switchTab('chat');
  };

  function renderConversationLists(list) {
    var convList = document.getElementById('convList');
    var sideHist = document.getElementById('sidebarHistory');
    if (convList) convList.innerHTML = '';
    if (sideHist) sideHist.innerHTML = '';
    list.forEach(function (c, i) {
      if (convList) {
        var row = document.createElement('div');
        row.className = 'list-item';
        row.innerHTML = '<div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;">' + esc(c.title || 'Untitled') + '</div><span class="mono muted">' + esc((c.modelId || '').slice(0, 14)) + '</span>';
        row.onclick = function () { openConversation(c.id, c.title || 'Untitled'); };
        convList.appendChild(row);
      }
      if (sideHist && i < 16) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'history-chip';
        chip.textContent = c.title || 'Untitled';
        chip.onclick = function () {
          window.switchTab('history');
          openConversation(c.id, c.title || 'Untitled');
        };
        sideHist.appendChild(chip);
      }
    });
  }

  window.filterConversations = function (q) {
    var query = String(q || '').trim().toLowerCase();
    var filtered = state.conversations.filter(function (c) {
      return !query || String(c.title || '').toLowerCase().indexOf(query) !== -1;
    });
    renderConversationLists(filtered);
  };

  function openConversation(id, title) {
    var box = document.getElementById('convDetail');
    if (box) box.innerHTML = '<span class="muted">Loading messages...</span>';

    var promise = state.mode === 'lan'
      ? lanApi('/api/conversations/' + encodeURIComponent(id) + '/messages').then(function (d) { return { msgs: d.messages || [], createdAt: Date.now() }; })
      : window.goarAccount.sync.loadChatBundle(id).then(function (bundle) {
          var created = (bundle && Number(bundle.createdAt)) || Date.now();
          var msgs = ((bundle && bundle.messages) || []).map(function (m) {
            return {
              role: String(m.participant || '').toUpperCase() === 'USER' ? 'user' : 'assistant',
              text: m.text || '',
              id: m.id || '',
              runId: m.runId || '',
              timestamp: Number(m.timestamp || created)
            };
          });
          return { msgs: msgs, createdAt: created };
        });

    promise.then(function (res) {
      var msgs = res.msgs || [];
      state.activeChatId = id;
      state.activeChatCreatedAt = res.createdAt || Date.now();
      state.selectedMessages = msgs;
      state.selectedTitle = title;
      state.selectedCreatedAt = res.createdAt || Date.now();
      if (!box) return;
      box.innerHTML =
        '<div class="panel-head" style="margin-bottom:6px;">' +
        '<strong style="font-size:14px;">' + esc(title) + '</strong>' +
        '<button type="button" class="primary" onclick="continueSelectedChat()">Continue in Chat</button>' +
        '</div>';
      msgs.forEach(function (m) {
        var el = document.createElement('div');
        el.className = 'msg ' + (m.role === 'user' ? 'user' : 'assistant');
        el.textContent = m.text || '';
        box.appendChild(el);
      });
    }).catch(function (e) { toast(e.message || 'Failed to load chat.'); });
  }

  window.continueSelectedChat = function () {
    if (!state.selectedMessages.length) return;
    state.activeChatCreatedAt = state.selectedCreatedAt || Date.now();
    state.chatHistory = [];
    var container = document.getElementById('chatMessages');
    if (container) container.innerHTML = '';
    state.selectedMessages.forEach(function (m) {
      var role = m.role === 'user' ? 'user' : 'assistant';
      state.chatHistory.push({
        role: role,
        content: m.text || '',
        id: m.id || '',
        runId: m.runId || '',
        timestamp: Number(m.timestamp || state.activeChatCreatedAt)
      });
      appendMsg(role, m.text || '');
    });
    window.switchTab('chat');
  };

  function populateModelSelect() {
    var sel = document.getElementById('modelSelect');
    if (!sel) return;
    var options = [];
    if (state.mode === 'cloud' && state.workspace) {
      var vaultKeys = (state.workspace.keyVault && state.workspace.keyVault.apiKeys) || [];
      vaultKeys.forEach(function (entry) {
        var p = normProv(entry.provider);
        if (PROVIDER_ENDPOINTS[p]) {
          options.push({
            value: p + '::' + PROVIDER_ENDPOINTS[p].defaultModel,
            label: String(entry.provider || p) + ' · ' + PROVIDER_ENDPOINTS[p].defaultModel
          });
        }
      });
      var enabled = (state.workspace.settings && state.workspace.settings.enabledModels) || [];
      enabled.slice(0, 20).forEach(function (m) {
        options.push({ value: String(m), label: String(m) });
      });
    }
    if (!options.length) {
      sel.innerHTML = '<option value="auto">No provider key configured</option>';
      return;
    }
    sel.innerHTML = options.map(function (o) {
      return '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>';
    }).join('');
  }

  function renderApps(builds) {
    var grid = document.getElementById('appsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    if (!builds.length) {
      grid.innerHTML = '<div class="card muted">No synced apps or games yet. Build one in Goar Studio for Android and sync to see it here.</div>';
      return;
    }
    builds.forEach(function (b) {
      var card = document.createElement('div');
      card.className = 'card';
      var slug = b.slug || '';
      var title = b.title || slug || 'App';
      var sub = (b.category || 'WEB') + (b.fileCount ? (' · ' + b.fileCount + ' files') : '');
      card.innerHTML =
        '<div style="font-weight:700;margin-bottom:4px;font-family:var(--font-heading);">' + esc(title) + '</div>' +
        '<div class="muted" style="margin-bottom:12px;">' + esc(sub) + '</div>' +
        '<button type="button" class="primary" style="width:100%;">Open Preview</button>';
      card.querySelector('button').onclick = function () {
        if (state.mode === 'lan') {
          var base = String(state.lanBaseUrl || '').replace(/\/+$/, '');
          window.open(base + '/apps/' + encodeURIComponent(slug) + '/' + encodeURIComponent(b.entryFile || 'index.html') + '?token=' + encodeURIComponent(state.pin), '_blank', 'noopener');
        } else {
          openCloudBuildPreview(slug, title);
        }
      };
      grid.appendChild(card);
    });
  }

  function openCloudBuildPreview(slug, title) {
    toast('Decrypting ' + title + '...');
    window.goarAccount.sync.loadBuildBundle(slug).then(function (bundle) {
      if (!bundle || !bundle.files) {
        toast('Build bundle is empty.');
        return;
      }
      var entry = (bundle.metadata && bundle.metadata.entryFile) || 'index.html';
      var html = bundle.files[entry] || bundle.files['index.html'] || '';
      var card = document.getElementById('buildPreviewCard');
      var frame = document.getElementById('buildPreviewFrame');
      var titleEl = document.getElementById('buildPreviewTitle');
      if (titleEl) titleEl.textContent = title;
      if (frame) frame.srcdoc = html;
      if (card) card.hidden = false;
      track('webchat_preview_build', { slug: slug });
    }).catch(function (e) { toast(e.message || 'Failed to decrypt build.'); });
  }

  window.closeBuildPreview = function () {
    var card = document.getElementById('buildPreviewCard');
    var frame = document.getElementById('buildPreviewFrame');
    if (frame) frame.srcdoc = '';
    if (card) card.hidden = true;
  };

  function renderVaultPanel() {
    var keysBox = document.getElementById('vaultKeysList');
    var mcpsBox = document.getElementById('vaultMcpsList');
    if (!state.workspace) {
      if (keysBox) keysBox.innerHTML = '<span class="muted">Sign in to decrypt your key vault.</span>';
      if (mcpsBox) mcpsBox.innerHTML = '<span class="muted">Sign in to view synced MCP servers.</span>';
      return;
    }
    var keys = (state.workspace.keyVault && state.workspace.keyVault.apiKeys) || [];
    if (keysBox) {
      keysBox.innerHTML = keys.length
        ? keys.map(function (k, idx) {
            return '<div class="table-row"><span class="mono">' + esc(k.provider) + ' · ' + esc(maskKey(k.key)) + '</span><button type="button" class="secondary" onclick="removeVaultApiKey(' + idx + ')">Remove</button></div>';
          }).join('')
        : '<span class="muted">No provider API keys stored in your vault yet.</span>';
    }
    var mcps = (state.workspace.settings && state.workspace.settings.mcpServers) || [];
    if (mcpsBox) {
      mcpsBox.innerHTML = mcps.length
        ? mcps.map(function (m) {
            return '<div class="table-row"><span><strong>' + esc(m.name || m.id) + '</strong><br><span class="mono muted">' + esc(m.url || '') + '</span></span><span class="pill">' + (m.enabled === false ? 'Off' : 'Active') + '</span></div>';
          }).join('')
        : '<span class="muted">No MCP servers synced yet.</span>';
    }
  }

  window.addVaultApiKey = function () {
    var prov = document.getElementById('vaultProvider').value;
    var rawKey = (document.getElementById('vaultApiKey').value || '').trim();
    if (!rawKey) return toast('Paste an API key first.');
    if (!window.goarAccount || !window.goarAccount.getUser()) {
      return toast('Sign in first to save encrypted keys.');
    }
    window.goarAccount.sync.saveKeyVault(function (cur) {
      var list = Array.isArray(cur.apiKeys) ? cur.apiKeys.slice() : [];
      list.push({
        id: 'web_' + Date.now(),
        name: prov + ' (Web)',
        key: rawKey,
        provider: prov
      });
      return { apiKeys: list };
    }).then(function () {
      document.getElementById('vaultApiKey').value = '';
      toast('Encrypted and synced to Goar Cloud Vault.');
      track('webchat_vault_key_saved', { label: prov });
      window.refreshWorkspace();
    }).catch(function (e) { toast(e.message || 'Could not save key.'); });
  };

  window.removeVaultApiKey = function (index) {
    window.goarAccount.sync.saveKeyVault(function (cur) {
      var list = Array.isArray(cur.apiKeys) ? cur.apiKeys.slice() : [];
      list.splice(index, 1);
      return { apiKeys: list };
    }).then(function () {
      toast('Removed key from vault.');
      window.refreshWorkspace();
    }).catch(function (e) { toast(e.message || 'Failed to remove key.'); });
  };

  function renderCloudUsage(rows) {
    var box = document.getElementById('usageTable');
    if (!box) return;
    if (!rows || !rows.length) {
      box.innerHTML = '<span class="muted">No synced token usage recorded yet.</span>';
      return;
    }
    box.innerHTML = rows.map(function (r) {
      var total = Number(r.inputTokens || 0) + Number(r.outputTokens || 0);
      return '<div class="table-row"><span class="mono">' + esc(r.modelId) + '</span><span class="mono muted">' + Number(r.requests || 0) + ' req · ' + total.toLocaleString() + ' tok</span></div>';
    }).join('');
  }

  window.refreshWorkspace = function () {
    if (state.mode === 'lan') {
      setStatus('Connecting', '');
      lanApi('/api/status').then(function (data) {
        setStatus('LAN Online', 'online');
        document.getElementById('statApps').textContent = String(data.appsCount || 0);
        document.getElementById('statModel').textContent = data.selectedModel || 'Auto';
        return Promise.all([lanApi('/api/conversations'), lanApi('/api/apps'), lanApi('/api/usage'), lanApi('/api/storage')]);
      }).then(function (res) {
        state.conversations = res[0].conversations || [];
        document.getElementById('statChats').textContent = String(state.conversations.length);
        renderConversationLists(state.conversations);
        renderApps(res[1].apps || []);
        var usageBox = document.getElementById('usageTable');
        if (usageBox) {
          var u = res[2].usage || [];
          usageBox.innerHTML = u.length
            ? u.map(function (r) { return '<div class="table-row"><span class="mono">' + esc(r.modelId) + '</span><span class="mono muted">' + Number(r.totalTokens || 0).toLocaleString() + ' tok</span></div>'; }).join('')
            : '<span class="muted">No usage recorded yet.</span>';
        }
        var storBox = document.getElementById('storageTable');
        if (storBox) {
          var b = res[3].buckets || [];
          storBox.innerHTML = b.length
            ? b.map(function (x) { return '<div class="table-row"><span>' + esc(x.label) + '</span><span class="mono muted">' + formatBytes(x.bytes) + '</span></div>'; }).join('')
            : '<span class="muted">No storage buckets reported.</span>';
        }
      }).catch(function (e) {
        setStatus('LAN Offline', 'offline');
        toast(e.message);
      });
      return;
    }

    if (!window.goarAccount || !window.goarAccount.getUser()) {
      setStatus('Sign in', '');
      return;
    }

    setStatus('Syncing', '');
    window.goarAccount.sync.pullWorkspace().then(function (ws) {
      if (!ws) return;
      state.workspace = ws;
      state.conversations = ws.chats || [];
      setStatus('Synced E2EE', 'online');
      document.getElementById('statChats').textContent = String(state.conversations.length);
      document.getElementById('statApps').textContent = String((ws.builds || []).length);
      document.getElementById('statMcps').textContent = String(((ws.settings && ws.settings.mcpServers) || []).length);
      document.getElementById('statModel').textContent = (ws.settings && ws.settings.selectedModel) || 'BYOK';
      renderConversationLists(state.conversations);
      renderApps(ws.builds || []);
      renderCloudUsage((ws.settings && ws.settings.usageStats) || []);
      populateModelSelect();
      renderVaultPanel();
      track('webchat_workspace_synced', { chats: state.conversations.length, builds: (ws.builds || []).length });
    }).catch(function (e) {
      setStatus('Sync Error', 'offline');
      toast(e.message || 'Cloud sync failed.');
    });
  };

  function sendCloudChat(prompt, btn) {
    var sel = document.getElementById('modelSelect');
    var chosen = sel ? sel.value : '';
    var keys = (state.workspace && state.workspace.keyVault && state.workspace.keyVault.apiKeys) || [];
    var provider = '';
    var model = '';
    if (chosen.indexOf('::') !== -1) {
      var parts = chosen.split('::');
      provider = normProv(parts[0]);
      model = parts[1];
    } else if (keys.length) {
      for (var i = 0; i < keys.length; i++) {
        var pk = normProv(keys[i].provider);
        if (PROVIDER_ENDPOINTS[pk]) {
          provider = pk;
          model = PROVIDER_ENDPOINTS[pk].defaultModel;
          break;
        }
      }
    }
    var matchKey = keys.find(function (k) { return normProv(k.provider) === provider; });
    if (!provider || !matchKey || !PROVIDER_ENDPOINTS[provider]) {
      appendMsg('assistant', 'Add an OpenAI, Open Router, Gemini, DeepSeek, Groq, Mistral AI, xAI, NVIDIA, or Anthropic key in Encrypted Vault to chat directly from the browser.');
      if (btn) btn.disabled = false;
      return;
    }

    var ep = PROVIDER_ENDPOINTS[provider];
    var wireMessages = state.chatHistory.map(function (m) {
      return { role: m.role === 'user' ? 'user' : 'assistant', content: m.content };
    });
    var fetchOpts;
    if (ep.kind === 'anthropic') {
      fetchOpts = {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': matchKey.key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: model || ep.defaultModel,
          max_tokens: 4096,
          messages: wireMessages
        })
      };
    } else {
      fetchOpts = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + matchKey.key
        },
        body: JSON.stringify({
          model: model || ep.defaultModel,
          messages: wireMessages
        })
      };
    }

    fetch(ep.url, fetchOpts).then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, data: d }; });
    }).then(function (res) {
      if (!res.ok) throw new Error((res.data.error && res.data.error.message) || 'Provider request failed');
      var reply = ep.kind === 'anthropic'
        ? ((res.data.content && res.data.content[0] && res.data.content[0].text) || '')
        : ((res.data.choices && res.data.choices[0] && res.data.choices[0].message && res.data.choices[0].message.content) || '');
      appendMsg('assistant', reply || 'Empty response');
      var turnNow = Date.now();
      var turnRunId = 'web_run_' + turnNow;
      var lastUser = state.chatHistory[state.chatHistory.length - 1];
      if (lastUser && !lastUser.runId) lastUser.runId = turnRunId;
      state.chatHistory.push({
        role: 'assistant',
        content: reply,
        id: 'm_a_' + turnNow + '_' + Math.random().toString(36).slice(2, 7),
        runId: turnRunId,
        timestamp: turnNow
      });
      if (!state.activeChatId) state.activeChatId = 'web-' + turnNow;
      if (!state.activeChatCreatedAt) state.activeChatCreatedAt = turnNow;
      var messagesDto = state.chatHistory.map(function (m, idx) {
        var msgId = m.id || ('m_' + state.activeChatCreatedAt + '_' + idx);
        var rid = m.runId || ('web_run_' + state.activeChatCreatedAt);
        var ts = Number(m.timestamp || (state.activeChatCreatedAt + idx));
        m.id = msgId;
        m.runId = rid;
        m.timestamp = ts;
        return {
          id: msgId,
          text: m.content,
          participant: m.role === 'user' ? 'USER' : 'MODEL',
          status: 'SUCCESS',
          timestamp: ts,
          modelName: model || ep.defaultModel,
          runId: rid,
          runSequence: idx
        };
      });
      var runsMap = {};
      messagesDto.forEach(function (m) {
        if (!runsMap[m.runId]) {
          runsMap[m.runId] = {
            id: m.runId,
            parentRunId: null,
            status: 'COMPLETED',
            startedAt: m.timestamp,
            lastCheckpointAt: m.timestamp,
            endedAt: m.timestamp,
            endReason: 'MODEL_COMPLETED',
            currentPass: 0
          };
        } else if (m.timestamp > runsMap[m.runId].endedAt) {
          runsMap[m.runId].endedAt = m.timestamp;
          runsMap[m.runId].lastCheckpointAt = m.timestamp;
        }
      });
      window.goarAccount.sync.saveChatBundle({
        chatId: state.activeChatId,
        title: (state.chatHistory[0] && state.chatHistory[0].content || 'Web Chat').slice(0, 60),
        modelId: model || ep.defaultModel,
        lastUpdated: turnNow,
        createdAt: state.activeChatCreatedAt,
        runs: Object.values(runsMap),
        messages: messagesDto
      }).catch(function () {});
      track('webchat_send', { label: provider });
    }).catch(function (e) {
      appendMsg('assistant', 'Error: ' + e.message);
    }).finally(function () {
      if (btn) btn.disabled = false;
    });
  }

  window.sendChat = function () {
    var input = document.getElementById('chatInput');
    if (!input) return;
    var prompt = input.value.trim();
    if (!prompt) return;
    input.value = '';
    appendMsg('user', prompt);
    var nowMs = Date.now();
    state.chatHistory.push({
      role: 'user',
      content: prompt,
      id: 'm_u_' + nowMs + '_' + Math.random().toString(36).slice(2, 7),
      runId: 'web_run_' + nowMs,
      timestamp: nowMs
    });
    var btn = document.getElementById('sendBtn');
    if (btn) btn.disabled = true;

    if (state.mode === 'lan') {
      lanApi('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ messages: state.chatHistory })
      }).then(function (data) {
        var reply = data.reply || data.error || 'No response';
        appendMsg('assistant', reply);
        state.chatHistory.push({ role: 'assistant', content: reply });
      }).catch(function (e) {
        appendMsg('assistant', 'Error: ' + e.message);
      }).finally(function () {
        if (btn) btn.disabled = false;
      });
      return;
    }

    sendCloudChat(prompt, btn);
  };

  window.runPhoneAction = function (action, payload) {
    if (state.mode !== 'lan') {
      toast('Switch to LAN Pair mode to trigger Android SDK intents.');
      return;
    }
    lanApi('/api/phone', {
      method: 'POST',
      body: JSON.stringify(Object.assign({ action: action }, payload || {}))
    }).then(function (res) {
      toast(res.detail || (res.ok ? 'Dispatched to phone' : 'Failed'));
    }).catch(function (e) { toast(e.message); });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var savedTheme = localStorage.getItem('goar_webui_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
    var urlEl = document.getElementById('lanBaseUrl');
    var pinEl = document.getElementById('pinInput');
    if (urlEl) urlEl.value = state.lanBaseUrl;
    if (pinEl) pinEl.value = state.pin;

    var menuToggle = document.getElementById('menuToggle');
    var appDrawer = document.getElementById('appDrawer');
    if (menuToggle && appDrawer) {
      menuToggle.addEventListener('click', function () { appDrawer.classList.toggle('closed'); });
    }
    var chatInput = document.getElementById('chatInput');
    if (chatInput) {
      chatInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          window.sendChat();
        }
      });
    }

    renderModeUi();

    var waitTimer = setInterval(function () {
      if (window.goarAccount && window.goarAccount.subscribe) {
        clearInterval(waitTimer);
        window.refreshWorkspace();
        window.goarAccount.subscribe(function () {
          if (state.mode === 'cloud') window.refreshWorkspace();
        });
      }
    }, 150);
  });
})();
