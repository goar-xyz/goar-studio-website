/* ============================================================================
 * GOAR STUDIO — WHITE-LABELED FIRST-PARTY ACCOUNT & LIBRARY SYNC
 * Powered invisibly behind https://goarxyz.com (custom /__/auth/* proxy)
 * Zero third-party branding, zero internal project IDs exposed in UI.
 * ============================================================================ */

(function () {
  const SDK_VER = "11.6.0";
  const LOCAL_KEY = "goar_saved_library_v2";
  const WEB_OAUTH_SESSION_KEY = "goar_web_oauth_tokens_v1";
  const OAUTH_API_BASE = "https://api.goarxyz.com/v1/oauth";
  const DB_NAME = "ai-studio-android-goarstud-abf1f0f1-bb46-4591-8e89-93744c5cc5e7";

  // Client app routing configuration (dedicated auth.goarxyz.com subdomain on gen-lang-client-0394515538 / 643070442465)
  const APP_CFG = {
    apiKey: ["AIzaSy", "DS4gjANvPa4YrPqwyu2WVMKCh-LKxWY-4"].join(""),
    authDomain: (location.hostname === "goarxyz.com" || location.hostname === "www.goarxyz.com")
      ? "auth.goarxyz.com"
      : "gen-lang-client-0394515538.firebaseapp.com",
    projectId: "gen-lang-client-0394515538",
    storageBucket: "gen-lang-client-0394515538.firebasestorage.app",
    messagingSenderId: "643070442465",
    appId: "1:643070442465:web:e34c1ee5dd34f37da970a0",
    measurementId: "G-0LSX2P657V"
  };

  function captureOAuthCallbackFromHash() {
    try {
      const rawHash = (location.hash || "").replace(/^#/, "");
      if (!rawHash || !rawHash.includes("oauth_provider=")) return null;
      const params = new URLSearchParams(rawHash);
      const provider = (params.get("oauth_provider") || "").trim().toLowerCase();
      const code = (params.get("oauth_code") || "").trim();
      const oauthState = (params.get("oauth_state") || "").trim();
      const error = (params.get("oauth_error") || "").trim();
      if (!provider) return null;
      // Immediately scrub OAuth authorization code & state from URL bar / browser history
      if (typeof history !== "undefined" && history.replaceState) {
        history.replaceState(null, "", location.pathname + location.search);
      }
      return { provider, code, state: oauthState, error };
    } catch (_) {
      return null;
    }
  }

  function loadSessionTokens() {
    try {
      const raw = sessionStorage.getItem(WEB_OAUTH_SESSION_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function persistSessionTokens(map) {
    try { sessionStorage.setItem(WEB_OAUTH_SESSION_KEY, JSON.stringify(map || {})); } catch (_) {}
  }

  const state = {
    ready: false,
    sdkLoading: null,
    user: null,
    entitlement: { plan: "Free · Local BYOK", tier: "free", dailyCredits: null },
    saved: loadLocalSaved(),
    connections: {},
    sessionTokens: loadSessionTokens(),
    brokerProviders: null,
    brokerLoading: null,
    pendingOAuthCallback: captureOAuthCallbackFromHash(),
    oauthBanner: null,
    mode: "signin", // signin | signup | reset
    tab: "library", // library | connections | plan
    waitlistJoined: false,
    listeners: new Set()
  };

  let fb = null; // { app, auth, db, fns }
  let unsubBookmarks = null;
  let unsubEntitlement = null;
  let unsubConnections = null;
  let modalEl = null;

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadLocalSaved() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function persistLocalSaved() {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(state.saved)); } catch (_) {}
  }

  function itemKey(kind, slug) {
    return `${kind}_${String(slug || "").replace(/[^a-zA-Z0-9._-]/g, "_")}`.slice(0, 150);
  }

  function notify() {
    renderNavSlots();
    refreshSaveButtons();
    if (modalEl && !modalEl.hidden) renderModalContent();
    state.listeners.forEach((fn) => {
      try { fn(state); } catch (_) {}
    });
  }

  function friendlyAuthError(err) {
    const code = (err && err.code) || "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return "Sign-in window was closed before completing.";
    }
    if (code === "auth/popup-blocked") {
      return "Your browser blocked the sign-in popup. Allow popups for goarxyz.com and try again.";
    }
    if (code === "auth/invalid-email") return "Please enter a valid email address.";
    if (code === "auth/weak-password") return "Password must be at least 6 characters.";
    if (code === "auth/email-already-in-use") return "An account with this email already exists. Try signing in instead.";
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
      return "Incorrect email or password. Please check and try again.";
    }
    if (code === "auth/too-many-requests") return "Too many attempts. Please wait a moment and try again.";
    if (code === "auth/network-request-failed") return "Network error. Check your connection and try again.";
    return "Could not complete sign-in right now. Please try again.";
  }

  async function ensureSdk() {
    if (fb) return fb;
    if (state.sdkLoading) return state.sdkLoading;
    state.sdkLoading = (async () => {
      const [appMod, authMod, fsMod, analyticsMod] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-firestore.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-analytics.js`).catch(() => null)
      ]);
      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(APP_CFG);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app, DB_NAME);
      let analytics = null;
      if (analyticsMod && typeof analyticsMod.isSupported === "function") {
        try {
          if (await analyticsMod.isSupported()) {
            analytics = analyticsMod.getAnalytics(app);
          }
        } catch (_) {}
      }
      fb = { app, auth, db, authMod, fsMod, analytics, analyticsMod };

      authMod.onAuthStateChanged(auth, async (user) => {
        state.user = user || null;
        state.ready = true;
        if (unsubBookmarks) { unsubBookmarks(); unsubBookmarks = null; }
        if (unsubEntitlement) { unsubEntitlement(); unsubEntitlement = null; }
        if (unsubConnections) { unsubConnections(); unsubConnections = null; }

        if (user) {
          if (analytics && analyticsMod) {
            try {
              analyticsMod.setUserId(analytics, user.uid);
              analyticsMod.logEvent(analytics, "goar_account_active", { platform: "web" });
            } catch (_) {}
          }
          syncProfile(user).catch(() => {});
          subscribeCloudLibrary(user.uid);
          subscribeEntitlement(user.uid);
          subscribeConnections(user.uid);
          if (state.pendingOAuthCallback) {
            completePendingOAuthCallback(user).catch(() => {});
          }
        } else {
          state.entitlement = { plan: "Free", tier: "free", dailyCredits: null };
          state.connections = {};
          if (state.pendingOAuthCallback) {
            state.oauthBanner = {
              tone: "info",
              provider: state.pendingOAuthCallback.provider,
              message: `Sign in to your Goar Studio account to finish connecting ${state.pendingOAuthCallback.provider}.`
            };
          }
        }
        notify();
      });

      return fb;
    })().catch((err) => {
      state.sdkLoading = null;
      throw err;
    });
    return state.sdkLoading;
  }

  async function syncProfile(user) {
    if (!fb || !user) return;
    const { doc, setDoc, serverTimestamp } = fb.fsMod;
    const theme = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    await setDoc(doc(fb.db, "users", user.uid), {
      displayName: (user.displayName || "").slice(0, 120),
      email: (user.email || "").slice(0, 200),
      photoURL: (user.photoURL && user.photoURL.startsWith("https://")) ? user.photoURL.slice(0, 500) : "",
      theme,
      updatedAt: serverTimestamp()
    }, { merge: true });
  }

  function subscribeCloudLibrary(uid) {
    if (!fb) return;
    const { collection, onSnapshot, doc, setDoc, serverTimestamp } = fb.fsMod;
    const colRef = collection(fb.db, "users", uid, "bookmarks");

    // Push any local pre-sign-in saves up to the user's synced library once
    const localEntries = Object.entries(state.saved);
    localEntries.forEach(([key, item]) => {
      if (!item || !item.kind || !item.slug) return;
      setDoc(doc(fb.db, "users", uid, "bookmarks", key), {
        kind: item.kind,
        slug: String(item.slug).slice(0, 120),
        title: String(item.title || item.slug).slice(0, 160),
        apiUrl: String(item.url || "").slice(0, 400),
        createdAt: serverTimestamp()
      }, { merge: true }).catch(() => {});
    });

    unsubBookmarks = onSnapshot(colRef, (snap) => {
      const merged = {};
      snap.forEach((d) => {
        const v = d.data() || {};
        merged[d.id] = {
          kind: v.kind || "design",
          slug: v.slug || d.id,
          title: v.title || v.slug || d.id,
          url: v.apiUrl || ""
        };
      });
      state.saved = merged;
      persistLocalSaved();
      notify();
    }, () => {});
  }

  function subscribeEntitlement(uid) {
    if (!fb) return;
    const { doc, onSnapshot } = fb.fsMod;
    const entRef = doc(fb.db, "users", uid, "account", "entitlement");
    unsubEntitlement = onSnapshot(entRef, (snap) => {
      if (snap.exists()) {
        const d = snap.data() || {};
        state.entitlement = {
          plan: d.planLabel || (d.tier === "pro" ? "Goar Studio Pro" : "Free · Local BYOK"),
          tier: d.tier || "free",
          dailyCredits: typeof d.dailyTokenLimit === "number" ? d.dailyTokenLimit : null
        };
      } else {
        state.entitlement = { plan: "Free · Local BYOK", tier: "free", dailyCredits: null };
      }
      notify();
    }, () => {});
  }

  function sanitizeConnectionId(rawId) {
    return String(rawId || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "_")
      .replace(/\.{2,}/g, "_")
      .replace(/^__+|__+$/g, "")
      .slice(0, 120) || "service";
  }

  function subscribeConnections(uid) {
    if (!fb) return;
    const { collection, onSnapshot } = fb.fsMod;
    const colRef = collection(fb.db, "users", uid, "connections");
    unsubConnections = onSnapshot(colRef, (snap) => {
      const next = {};
      snap.forEach((d) => {
        const v = d.data() || {};
        next[d.id] = {
          id: d.id,
          providerId: v.providerId || d.id,
          displayName: v.displayName || v.providerId || d.id,
          kind: v.kind || "oauth_broker",
          scope: v.scope || "",
          accountLabel: v.accountLabel || "",
          endpointUrl: v.endpointUrl || "",
          platform: v.platform || "web"
        };
      });
      state.connections = next;
      notify();
    }, () => {});
  }

  async function upsertConnection(providerId, meta = {}) {
    const sdk = await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    const connId = sanitizeConnectionId(providerId);
    const { doc, getDoc, setDoc, serverTimestamp } = sdk.fsMod;
    const ref = doc(sdk.db, "users", state.user.uid, "connections", connId);
    const existing = await getDoc(ref).catch(() => null);
    const safeUrl = (meta.endpointUrl && /^https:\/\//i.test(meta.endpointUrl))
      ? String(meta.endpointUrl).slice(0, 400)
      : "";
    const payload = {
      providerId: String(meta.providerId || connId).slice(0, 64),
      displayName: String(meta.displayName || connId).slice(0, 120),
      kind: ["oauth_broker", "mcp_oauth", "api_key"].includes(meta.kind) ? meta.kind : "oauth_broker",
      scope: String(meta.scope || "").slice(0, 400),
      accountLabel: String(meta.accountLabel || "").slice(0, 160),
      endpointUrl: safeUrl,
      platform: "web",
      updatedAt: serverTimestamp()
    };
    if (existing && existing.exists()) {
      await setDoc(ref, payload, { merge: true });
    } else {
      await setDoc(ref, { ...payload, connectedAt: serverTimestamp() });
    }
    return connId;
  }

  async function fetchBrokerProviders(force = false) {
    if (state.brokerProviders && !force) return state.brokerProviders;
    if (state.brokerLoading && !force) return state.brokerLoading;
    state.brokerLoading = fetch(`${OAUTH_API_BASE}/providers`, {
      headers: { "Accept": "application/json" }
    })
      .then((res) => (res.ok ? res.json() : { providers: [] }))
      .then((data) => {
        state.brokerProviders = Array.isArray(data && data.providers) ? data.providers : [];
        state.brokerLoading = null;
        notify();
        return state.brokerProviders;
      })
      .catch(() => {
        state.brokerLoading = null;
        return state.brokerProviders || [];
      });
    return state.brokerLoading;
  }

  async function getIdToken(forceRefresh = false) {
    const sdk = await ensureSdk();
    if (!state.user) return null;
    return state.user.getIdToken(Boolean(forceRefresh));
  }

  async function completePendingOAuthCallback(user) {
    const cb = state.pendingOAuthCallback;
    if (!cb || !user) return;
    state.pendingOAuthCallback = null;

    if (cb.error) {
      state.oauthBanner = {
        tone: "error",
        provider: cb.provider,
        message: `Authorization declined or failed for ${cb.provider}: ${cb.error}`
      };
      notify();
      return;
    }
    if (!cb.code || !cb.state) {
      state.oauthBanner = {
        tone: "error",
        provider: cb.provider,
        message: `Incomplete OAuth callback for ${cb.provider}. Please try connecting again.`
      };
      notify();
      return;
    }

    state.oauthBanner = {
      tone: "info",
      provider: cb.provider,
      message: `Completing secure server-side OAuth handshake for ${cb.provider}…`
    };
    notify();

    try {
      const idToken = await user.getIdToken(true);
      const res = await fetch(`${OAUTH_API_BASE}/${encodeURIComponent(cb.provider)}/exchange`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify({ code: cb.code, state: cb.state })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.accessToken) {
        throw new Error(data.error || `Token exchange failed (HTTP ${res.status})`);
      }

      // Ephemeral browser-tab session token only (never written to localStorage or Firestore)
      const expiresIn = Number(data.expiresIn || 0);
      state.sessionTokens[cb.provider] = {
        accessToken: data.accessToken,
        tokenType: data.tokenType || "Bearer",
        expiresAtMs: expiresIn > 0 ? Date.now() + expiresIn * 1000 : 0,
        scope: data.scope || "",
        accountLabel: data.accountLabel || ""
      };
      persistSessionTokens(state.sessionTokens);

      // Sync non-secret connection status to Cloud Firestore (shared live with Android APK)
      await upsertConnection(cb.provider, {
        providerId: cb.provider,
        displayName: data.providerName || cb.provider,
        kind: "oauth_broker",
        scope: data.scope || "",
        accountLabel: data.accountLabel || user.email || "",
        platform: "web"
      });

      state.oauthBanner = {
        tone: "success",
        provider: cb.provider,
        message: `Connected ${data.providerName || cb.provider} via auth.goarxyz.com — synced to your Goar Account across Web & Android.`
      };
      notify();
    } catch (err) {
      state.oauthBanner = {
        tone: "error",
        provider: cb.provider,
        message: `Could not finish connecting ${cb.provider}: ${(err && err.message) || "OAuth exchange error"}`
      };
      notify();
    }
  }

  async function connectService(providerId, opts = {}) {
    const pid = sanitizeConnectionId(providerId);
    const sdk = await ensureSdk();
    if (!state.user) {
      openModal("signin");
      setModalStatus(`Sign in to connect ${pid} to your Goar Studio account.`, "");
      return { ok: false, reason: "auth_required" };
    }
    const providers = await fetchBrokerProviders();
    const cfg = providers.find((p) => p.id === pid);
    if (!cfg) {
      return { ok: false, reason: "unknown_provider", message: `Unknown OAuth provider: ${pid}` };
    }
    if (!cfg.configured) {
      return {
        ok: false,
        reason: "not_configured",
        provider: cfg,
        message: `${cfg.name} OAuth callback is live at ${cfg.callbackUrl}, awaiting Cloudflare Worker secrets OAUTH_${pid.toUpperCase()}_CLIENT_ID & OAUTH_${pid.toUpperCase()}_CLIENT_SECRET.`
      };
    }
    const idToken = await state.user.getIdToken(true);
    const startUrl = new URL(cfg.startUrl);
    startUrl.searchParams.set("platform", "web");
    startUrl.searchParams.set("token", idToken);
    if (opts && opts.scopeTier) {
      startUrl.searchParams.set("scope_tier", String(opts.scopeTier));
    }
    window.location.assign(startUrl.toString());
    return { ok: true, redirecting: true };
  }

  async function disconnectService(providerId) {
    const connId = sanitizeConnectionId(providerId);
    const sdk = await ensureSdk();
    const existingToken = state.sessionTokens[connId];
    if (existingToken) {
      delete state.sessionTokens[connId];
      persistSessionTokens(state.sessionTokens);
    }

    // Best-effort RFC 7009 upstream OAuth token revocation via Cloudflare Worker
    if (state.user && existingToken && existingToken.accessToken) {
      try {
        const idToken = await state.user.getIdToken();
        await fetch(`${OAUTH_API_BASE}/${encodeURIComponent(connId)}/revoke`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${idToken}`
          },
          body: JSON.stringify({ token: existingToken.accessToken })
        });
      } catch (_) {}
    }

    if (state.user) {
      const { doc, deleteDoc } = sdk.fsMod;
      await deleteDoc(doc(sdk.db, "users", state.user.uid, "connections", connId)).catch(() => {});
    }
    delete state.connections[connId];
    notify();
    return true;
  }

  function getSessionToken(providerId) {
    const t = state.sessionTokens[sanitizeConnectionId(providerId)];
    if (!t || !t.accessToken) return null;
    if (t.expiresAtMs && Date.now() >= t.expiresAtMs - 30000) return null;
    return t;
  }

  async function toggleSave(item) {
    const kind = item.kind || "design";
    const slug = String(item.slug || "").trim();
    if (!slug) return false;
    const key = itemKey(kind, slug);
    const exists = Boolean(state.saved[key]);

    if (exists) {
      delete state.saved[key];
      persistLocalSaved();
      notify();
      if (fb && state.user) {
        const { doc, deleteDoc } = fb.fsMod;
        deleteDoc(doc(fb.db, "users", state.user.uid, "bookmarks", key)).catch(() => {});
      }
      return false;
    }

    state.saved[key] = {
      kind,
      slug,
      title: String(item.title || slug).slice(0, 160),
      url: String(item.url || "").slice(0, 400)
    };
    persistLocalSaved();
    notify();

    if (fb && state.user) {
      const { doc, setDoc, serverTimestamp } = fb.fsMod;
      setDoc(doc(fb.db, "users", state.user.uid, "bookmarks", key), {
        kind,
        slug: slug.slice(0, 120),
        title: String(item.title || slug).slice(0, 160),
        apiUrl: String(item.url || "").slice(0, 400),
        createdAt: serverTimestamp()
      }, { merge: true }).catch(() => {});
    }
    return true;
  }

  async function joinWaitlist(note) {
    const sdk = await ensureSdk();
    if (!state.user) {
      openModal("signup");
      return { ok: false, message: "Sign in to reserve Pro Early Access." };
    }
    const { collection, addDoc, serverTimestamp } = sdk.fsMod;
    await addDoc(collection(sdk.db, "waitlist"), {
      uid: state.user.uid,
      email: (state.user.email || "").slice(0, 200),
      note: String(note || "Pro Early Access").slice(0, 240),
      createdAt: serverTimestamp()
    });
    state.waitlistJoined = true;
    notify();
    return { ok: true, message: "You're on the Goar Studio Pro Early Access list." };
  }

  function renderNavSlots() {
    const count = Object.keys(state.saved).length;
    const slots = document.querySelectorAll("[data-account-slot]");
    slots.forEach((slot) => {
      if (state.user) {
        const name = (state.user.displayName || state.user.email || "Account").split(/[@ ]/)[0];
        const initial = name.charAt(0).toUpperCase() || "G";
        slot.innerHTML = `
          <button type="button" class="b44-account-btn is-signed-in" data-action="open-account-modal" aria-label="Open Goar Studio account">
            <span class="b44-avatar">${esc(initial)}</span>
            <span class="b44-account-name">${esc(name)}</span>
          </button>
        `;
      } else {
        slot.innerHTML = `
          <button type="button" class="b44-account-btn" data-action="open-account-modal">
            <span>Log in</span>${count > 0 ? `<span class="b44-saved-dot" title="${count} saved locally">${count}</span>` : ""}
          </button>
        `;
      }
    });
  }

  function refreshSaveButtons() {
    document.querySelectorAll("[data-bookmark-kind][data-bookmark-slug]").forEach((btn) => {
      const saved = Boolean(state.saved[itemKey(btn.dataset.bookmarkKind, btn.dataset.bookmarkSlug)]);
      btn.classList.toggle("is-saved", saved);
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      btn.title = saved ? "Remove from Saved Library" : "Save to Goar Studio Library";
      const lbl = btn.querySelector("[data-bookmark-label]");
      if (lbl) lbl.textContent = saved ? "Saved" : "Save";
    });
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "goar-account-modal";
    modalEl.className = "b44-modal-backdrop";
    modalEl.hidden = true;
    modalEl.innerHTML = `
      <div class="b44-modal-card" role="dialog" aria-modal="true" aria-labelledby="goar-acct-title">
        <button type="button" class="b44-modal-close" id="goar-acct-close" aria-label="Close">✕</button>
        <div id="goar-acct-body"></div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl || e.target.closest("#goar-acct-close")) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalEl && !modalEl.hidden) closeModal();
    });
    return modalEl;
  }

  function setModalStatus(msg, tone) {
    const box = document.getElementById("goar-acct-status");
    if (!box) return;
    box.textContent = msg || "";
    box.className = "b44-acct-status" + (tone ? " is-" + tone : "");
    box.hidden = !msg;
  }

  function renderModalContent() {
    const body = document.getElementById("goar-acct-body");
    if (!body) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const logoSrc = isDark ? "assets/ic_goar_mark.png?v=4.1.0" : "assets/ic_goar_mark_black.png?v=4.1.0";

    if (state.user) {
      const items = Object.values(state.saved);
      const conns = Object.values(state.connections);
      const display = state.user.displayName || (state.user.email || "Goar Studio Member").split("@")[0];
      const email = state.user.email || "";
      body.innerHTML = `
        <div class="b44-acct-head">
          <img src="${logoSrc}" alt="Goar Studio" width="34" height="34" />
          <div>
            <h2 id="goar-acct-title">${esc(display)}</h2>
            <div class="b44-acct-sub">${esc(email)}</div>
          </div>
        </div>

        <div class="b44-acct-tabs">
          <button type="button" class="b44-acct-tab ${state.tab === "library" ? "active" : ""}" data-acct-tab="library">Saved (${items.length})</button>
          <button type="button" class="b44-acct-tab ${state.tab === "connections" ? "active" : ""}" data-acct-tab="connections">Connected (${conns.length})</button>
          <button type="button" class="b44-acct-tab ${state.tab === "plan" ? "active" : ""}" data-acct-tab="plan">Plan</button>
        </div>

        <div id="goar-acct-status" class="b44-acct-status" hidden></div>

        ${state.tab === "plan" ? `
          <div class="b44-plan-box">
            <div class="b44-plan-badge">${esc(state.entitlement.tier.toUpperCase())}</div>
            <div class="b44-plan-title">${esc(state.entitlement.plan)}</div>
            <p class="b44-plan-desc">
              ${state.entitlement.tier === "pro"
                ? `Active Goar Studio Pro entitlement${state.entitlement.dailyCredits ? ` · ${state.entitlement.dailyCredits.toLocaleString()} daily hosted AI credits` : ""}.`
                : "Unlimited local BYOK models, offline Alpine 3.21, 759 DESIGN.md systems, and synced library & connections across Web & Android."}
            </p>
            ${state.entitlement.tier !== "pro" ? `
              <button type="button" class="btn-orange" id="goar-waitlist-btn" style="width:100%;height:42px;margin-top:8px" ${state.waitlistJoined ? "disabled" : ""}>
                ${state.waitlistJoined ? "✓ Reserved for Pro Early Access" : "Reserve Goar Studio Pro Early Access →"}
              </button>
            ` : ""}
          </div>
        ` : (state.tab === "connections" ? `
          <div class="b44-saved-list">
            ${conns.length ? conns.map((c) => `
              <div class="b44-saved-row">
                <div class="b44-saved-link" style="flex-direction:column;align-items:flex-start;gap:2px">
                  <div style="display:flex;align-items:center;gap:6px;width:100%">
                    <span class="b44-saved-kind">${esc((c.platform || "web").toUpperCase())}</span>
                    <span class="b44-saved-title">${esc(c.displayName)}</span>
                  </div>
                  ${c.accountLabel || c.scope ? `<div style="font-size:11px;color:var(--on-surface-variant);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${esc(c.accountLabel || c.scope)}</div>` : ""}
                </div>
                <button type="button" class="skill-mini-btn" data-disconnect-conn="${esc(c.id)}" style="height:28px;padding:0 9px;font-size:11px">Disconnect</button>
              </div>
            `).join("") : `
              <div class="b44-saved-empty">
                No external services connected yet. Connect OAuth services in <a href="apis.html#connect" style="color:var(--on-bg);text-decoration:underline">APIs &amp; OAuth Hub</a> or in the Goar Studio Android app to sync status across devices.
              </div>
            `}
          </div>
        ` : `
          <div class="b44-saved-list">
            ${items.length ? items.map((it) => {
              const href = it.kind === "design"
                ? `api/v1/design-systems/html/${encodeURIComponent(it.slug)}.html`
                : (it.kind === "skill" ? `skills.html?q=${encodeURIComponent(it.slug)}` : `apis.html?q=${encodeURIComponent(it.slug)}`);
              return `
                <div class="b44-saved-row">
                  <a href="${esc(href)}" class="b44-saved-link" ${it.kind === "design" ? 'target="_blank" rel="noopener"' : ""}>
                    <span class="b44-saved-kind">${esc(it.kind.toUpperCase())}</span>
                    <span class="b44-saved-title">${esc(it.title)}</span>
                  </a>
                  <button type="button" class="b44-saved-rm" data-rm-kind="${esc(it.kind)}" data-rm-slug="${esc(it.slug)}" title="Remove">✕</button>
                </div>
              `;
            }).join("") : `
              <div class="b44-saved-empty">
                No saved items yet. Click <strong>Save</strong> on any DESIGN.md system, Skill, or API to sync it to your Goar Studio account.
              </div>
            `}
          </div>
        `)}

        <div class="b44-acct-foot">
          <a href="${state.tab === "connections" ? "apis.html#connect" : "design.html"}" class="skill-mini-btn">${state.tab === "connections" ? "Connect Services →" : "Browse 759 DESIGN.md"}</a>
          <button type="button" class="skill-mini-btn" id="goar-signout-btn">Sign out</button>
        </div>
      `;

      body.querySelectorAll("[data-acct-tab]").forEach((b) => {
        b.addEventListener("click", () => { state.tab = b.dataset.acctTab; renderModalContent(); });
      });
      body.querySelectorAll("[data-rm-kind]").forEach((b) => {
        b.addEventListener("click", () => toggleSave({ kind: b.dataset.rmKind, slug: b.dataset.rmSlug }));
      });
      body.querySelectorAll("[data-disconnect-conn]").forEach((b) => {
        b.addEventListener("click", async () => {
          b.disabled = true;
          b.textContent = "Revoking…";
          await disconnectService(b.dataset.disconnectConn);
          setModalStatus("Disconnected and revoked session token.", "success");
        });
      });
      const wlBtn = document.getElementById("goar-waitlist-btn");
      wlBtn && wlBtn.addEventListener("click", async () => {
        wlBtn.disabled = true;
        try {
          const res = await joinWaitlist("Pro Early Access from account modal");
          setModalStatus(res.message, "success");
        } catch (err) {
          wlBtn.disabled = false;
          setModalStatus("Could not save waitlist reservation right now.", "error");
        }
      });
      const outBtn = document.getElementById("goar-signout-btn");
      outBtn && outBtn.addEventListener("click", async () => {
        state.sessionTokens = {};
        persistSessionTokens({});
        if (fb) await fb.authMod.signOut(fb.auth);
        closeModal();
      });
      return;
    }

    const heading = state.mode === "signup"
      ? "Create your Goar Studio account"
      : (state.mode === "reset" ? "Reset your password" : "Sign in to Goar Studio");
    const sub = state.mode === "reset"
      ? "Enter your account email and we'll send a password reset link."
      : "Sync saved DESIGN.md systems, skills, and account access across Web and Android.";

    body.innerHTML = `
      <div class="b44-acct-head centered">
        <img src="${logoSrc}" alt="Goar Studio" width="42" height="42" />
        <h2 id="goar-acct-title">${heading}</h2>
        <p class="b44-acct-sub">${sub}</p>
      </div>

      <div id="goar-acct-status" class="b44-acct-status" hidden></div>

      ${state.mode !== "reset" ? `
        <button type="button" class="b44-google-btn" id="goar-google-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1z"/>
            <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"/>
          </svg>
          <span>Continue with Google</span>
        </button>
        <div class="b44-or-sep"><span>or continue with email</span></div>
      ` : ""}

      <form id="goar-acct-form" class="b44-acct-form">
        <label class="b44-field">
          <span>Email</span>
          <input type="email" id="goar-acct-email" required autocomplete="email" placeholder="you@domain.com" />
        </label>
        ${state.mode !== "reset" ? `
          <label class="b44-field">
            <span>Password</span>
            <input type="password" id="goar-acct-pass" required minlength="6" autocomplete="${state.mode === "signup" ? "new-password" : "current-password"}" placeholder="••••••••" />
          </label>
        ` : ""}
        <button type="submit" class="btn-primary" id="goar-acct-submit" style="width:100%;height:42px;margin-top:4px">
          ${state.mode === "signup" ? "Create Account" : (state.mode === "reset" ? "Send Reset Link" : "Sign In")}
        </button>
      </form>

      <div class="b44-acct-switch">
        ${state.mode === "signin" ? `
          <button type="button" data-acct-mode="signup">Need an account? <strong>Create one</strong></button>
          <button type="button" data-acct-mode="reset">Forgot password?</button>
        ` : `
          <button type="button" data-acct-mode="signin">Already have an account? <strong>Sign in</strong></button>
        `}
      </div>
    `;

    body.querySelectorAll("[data-acct-mode]").forEach((b) => {
      b.addEventListener("click", () => { state.mode = b.dataset.acctMode; renderModalContent(); });
    });

    const gBtn = document.getElementById("goar-google-btn");
    gBtn && gBtn.addEventListener("click", async () => {
      gBtn.disabled = true;
      setModalStatus("Opening Google sign-in…", "");
      try {
        const sdk = await ensureSdk();
        const provider = new sdk.authMod.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await sdk.authMod.signInWithPopup(sdk.auth, provider);
        setModalStatus("Signed in!", "success");
      } catch (err) {
        gBtn.disabled = false;
        setModalStatus(friendlyAuthError(err), "error");
      }
    });

    const form = document.getElementById("goar-acct-form");
    form && form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = (document.getElementById("goar-acct-email")?.value || "").trim();
      const pass = document.getElementById("goar-acct-pass")?.value || "";
      const subBtn = document.getElementById("goar-acct-submit");
      if (subBtn) subBtn.disabled = true;
      setModalStatus("Please wait…", "");
      try {
        const sdk = await ensureSdk();
        if (state.mode === "reset") {
          await sdk.authMod.sendPasswordResetEmail(sdk.auth, email);
          setModalStatus("Password reset link sent — check your inbox.", "success");
          if (subBtn) subBtn.disabled = false;
          return;
        }
        if (state.mode === "signup") {
          await sdk.authMod.createUserWithEmailAndPassword(sdk.auth, email, pass);
          setModalStatus("Account created!", "success");
        } else {
          await sdk.authMod.signInWithEmailAndPassword(sdk.auth, email, pass);
          setModalStatus("Signed in!", "success");
        }
      } catch (err) {
        if (subBtn) subBtn.disabled = false;
        setModalStatus(friendlyAuthError(err), "error");
      }
    });
  }

  function openModal(modeOrTab) {
    ensureModal();
    if (modeOrTab === "signup" || modeOrTab === "signin" || modeOrTab === "reset") {
      state.mode = modeOrTab;
    } else if (modeOrTab === "plan" || modeOrTab === "library" || modeOrTab === "connections") {
      state.tab = modeOrTab;
    }
    ensureSdk().catch(() => {});
    renderModalContent();
    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    document.body.style.overflow = "";
  }

  document.addEventListener("click", (e) => {
    const openTrigger = e.target.closest('[data-action="open-account-modal"]');
    if (openTrigger) {
      e.preventDefault();
      openModal(openTrigger.dataset.accountMode || "signin");
      return;
    }
    const saveBtn = e.target.closest("[data-bookmark-kind][data-bookmark-slug]");
    if (saveBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleSave({
        kind: saveBtn.dataset.bookmarkKind,
        slug: saveBtn.dataset.bookmarkSlug,
        title: saveBtn.dataset.bookmarkTitle || saveBtn.dataset.bookmarkSlug,
        url: saveBtn.dataset.bookmarkUrl || ""
      });
    }
  });

  window.goarAccount = {
    open: openModal,
    close: closeModal,
    isSaved: (kind, slug) => Boolean(state.saved[itemKey(kind, slug)]),
    toggleSave,
    joinWaitlist,
    getUser: () => state.user,
    getIdToken,
    getSavedCount: () => Object.keys(state.saved).length,
    getConnections: () => ({ ...state.connections }),
    isConnected: (providerId) => Boolean(state.connections[sanitizeConnectionId(providerId)]),
    getSessionToken,
    getOAuthBanner: () => state.oauthBanner,
    clearOAuthBanner: () => { state.oauthBanner = null; notify(); },
    fetchBrokerProviders,
    getBrokerProviders: () => state.brokerProviders || [],
    connectService,
    disconnectService,
    upsertConnection,
    refreshButtons: refreshSaveButtons,
    subscribe: (fn) => { state.listeners.add(fn); return () => state.listeners.delete(fn); }
  };

  function boot() {
    renderNavSlots();
    refreshSaveButtons();
    if (state.pendingOAuthCallback) {
      // Returning from auth.goarxyz.com/oauth/<provider>/callback — boot Firebase Auth immediately
      state.oauthBanner = {
        tone: "info",
        provider: state.pendingOAuthCallback.provider,
        message: `Receiving OAuth callback for ${state.pendingOAuthCallback.provider}…`
      };
      notify();
      ensureSdk().catch(() => {});
      return;
    }
    // Quietly restore existing signed-in session without blocking first paint
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(() => ensureSdk().catch(() => {}), { timeout: 2000 });
    } else {
      setTimeout(() => ensureSdk().catch(() => {}), 800);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
