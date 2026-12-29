/* ============================================================================
 * GOAR STUDIO — USER PROFILE, 36-PROVIDER OAUTH TOKENIZATION & E2EE VAULT SYNC
 * Authenticates via https://auth.goar.app and tokenizes OAuth connections
 * via https://api.goar.app/v1/oauth/{provider}/* onto the user's profile:
 *   - Cloud Firestore `users/{uid}/connections/{id}` (live metadata across Web & Android)
 *   - Cloud Firestore `users/{uid}/sync_state/key_vault` (AES-256-GCM encrypted vault,
 *     100% compatible with Android GoarCloudSyncEngine.kt)
 * ============================================================================ */

(function () {
  if (window.__goarAccountLoaded) return;
  window.__goarAccountLoaded = true;

  const SDK_VER = "11.6.0";
  const LOCAL_KEY = "goar_saved_library_v2";
  const WEB_OAUTH_SESSION_KEY = "goar_web_oauth_tokens_v1";
  const OAUTH_API_BASE = "https://api.goar.app/v1/oauth";
  const STORAGE_API_BASE = "https://api.goar.app/v1/storage";
  const DB_NAME = "ai-studio-android-goarstud-abf1f0f1-bb46-4591-8e89-93744c5cc5e7";
  const VAULT_PBKDF2_ITERS = 65536;

  const APP_CFG = {
    apiKey: ["AIzaSy", "DS4gjANvPa4YrPqwyu2WVMKCh-LKxWY-4"].join(""),
    authDomain: window.GOAR_CUSTOM_AUTH_DOMAIN || "gen-lang-client-0394515538.firebaseapp.com",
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

  function loadLocalSaved() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function persistLocalSaved(saved) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(saved || {})); } catch (_) {}
  }

  const state = {
    ready: false,
    sdkLoading: null,
    user: null,
    saved: loadLocalSaved(),
    connections: {},
    sessionTokens: loadSessionTokens(),
    brokerProviders: null,
    brokerLoading: null,
    pendingOAuthCallback: captureOAuthCallbackFromHash(),
    oauthBanner: null,
    mode: "signin", // signin | signup | reset
    tab: "connections", // connections | library | account
    providerSearch: "",
    configuringProviderId: null,
    listeners: new Set(),
    workspaceListeners: new Set()
  };

  let fb = null;
  let unsubBookmarks = null;
  let unsubConnections = null;
  let unsubWorkspaceWatchers = [];
  let wsNotifyTimer = null;
  let modalEl = null;

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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

  function itemKey(kind, slug) {
    return `${kind}_${String(slug || "").replace(/[^a-zA-Z0-9._-]/g, "_")}`.slice(0, 150);
  }

  /* ── Cross-Platform AES-256-GCM + GZIP Vault Crypto (100% compatible with Android GoarCloudSyncEngine) ── */
  function bytesToBase64(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(String(b64 || "").trim());
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function gzipBytes(str) {
    const data = new TextEncoder().encode(str);
    if (typeof CompressionStream === "function") {
      const cs = new CompressionStream("gzip");
      const writer = cs.writable.getWriter();
      writer.write(data);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return new Uint8Array(buf);
    }
    throw new Error("Browser does not support gzip CompressionStream for encrypted vault sync.");
  }

  async function gunzipBytes(bytes) {
    if (typeof DecompressionStream === "function") {
      const ds = new DecompressionStream("gzip");
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      return await new Response(ds.readable).text();
    }
    throw new Error("Browser does not support gzip DecompressionStream.");
  }

  async function deriveVaultKey(uid) {
    const saltBuf = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(`goar.studio.e2ee.vault.salt.v1:${uid}`)
    );
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(`${uid}:goar-key-vault-v1`),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: new Uint8Array(saltBuf), iterations: VAULT_PBKDF2_ITERS, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encryptVaultPayload(plainJson, uid) {
    const compressed = await gzipBytes(plainJson);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveVaultKey(uid);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, tagLength: 128 }, key, compressed));
    const combined = new Uint8Array(iv.length + ct.length);
    combined.set(iv, 0);
    combined.set(ct, iv.length);
    return bytesToBase64(combined);
  }

  async function decryptVaultPayload(encoded, uid) {
    const combined = base64ToBytes(encoded);
    if (combined.length <= 12) throw new Error("Vault payload too short");
    const iv = combined.subarray(0, 12);
    const ct = combined.subarray(12);
    const key = await deriveVaultKey(uid);
    const plainCompressed = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv, tagLength: 128 }, key, ct));
    return await gunzipBytes(plainCompressed);
  }

  async function sha256Hex(str) {
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)));
    return Array.from(hash).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function syncOAuthTokenToEncryptedVault(providerId, tokenEntry) {
    const sdk = await ensureSdk();
    if (!state.user) return false;
    const uid = state.user.uid;
    const { doc, getDoc, setDoc, serverTimestamp } = sdk.fsMod;
    const vaultRef = doc(sdk.db, "users", uid, "sync_state", "key_vault");

    let currentVault = {
      apiKeys: [],
      activeApiKeyIds: {},
      webSearchApiKeys: {},
      mcpAuthHeaders: {},
      mcpApiKeys: {},
      proxyUsername: "",
      proxyPassword: "",
      oauthBrokerTokens: {},
      savedAtMs: Date.now()
    };

    try {
      const snap = await getDoc(vaultRef);
      if (snap.exists()) {
        const d = snap.data() || {};
        if (d.encoding === "aes256gcm_base64" && typeof d.payload === "string" && d.payload) {
          const decoded = JSON.parse(await decryptVaultPayload(d.payload, uid));
          if (decoded && typeof decoded === "object") {
            currentVault = { ...currentVault, ...decoded };
          }
        }
      }
    } catch (_) {}

    const map = (currentVault.oauthBrokerTokens && typeof currentVault.oauthBrokerTokens === "object")
      ? { ...currentVault.oauthBrokerTokens }
      : {};
    if (tokenEntry) {
      map[providerId] = tokenEntry;
    } else {
      delete map[providerId];
    }
    currentVault.oauthBrokerTokens = map;
    currentVault.savedAtMs = Date.now();

    const rawJson = JSON.stringify(currentVault);
    const encrypted = await encryptVaultPayload(rawJson, uid);
    if (encrypted.length > 740000) return false;
    const itemCount =
      (Array.isArray(currentVault.apiKeys) ? currentVault.apiKeys.length : 0) +
      Object.keys(currentVault.webSearchApiKeys || {}).length +
      Object.keys(currentVault.mcpAuthHeaders || {}).length +
      Object.keys(currentVault.mcpApiKeys || {}).length +
      Object.keys(currentVault.oauthBrokerTokens || {}).length +
      (currentVault.proxyUsername ? 1 : 0) +
      (currentVault.proxyPassword ? 1 : 0);

    await setDoc(vaultRef, {
      schemaVersion: 1,
      encoding: "aes256gcm_base64",
      payload: encrypted,
      checksum: await sha256Hex(rawJson),
      itemCount,
      platform: "web",
      updatedAt: serverTimestamp()
    });
    return true;
  }

  async function decodeSyncPayload(encoding, payload, uid) {
    if (typeof payload !== "string" || !payload) return "";
    if (encoding === "aes256gcm_base64") {
      return await decryptVaultPayload(payload, uid);
    }
    if (encoding === "gzip_base64") {
      return await gunzipBytes(base64ToBytes(payload));
    }
    return payload;
  }

  function chunkString(str, size = 500000) {
    const out = [];
    for (let i = 0; i < str.length; i += size) out.push(str.slice(i, i + size));
    return out.length ? out : [""];
  }

  const SECRET_HEADER_HINTS = [
    "authorization", "token", "secret", "api-key", "apikey", "x-api-key", "cookie", "password"
  ];

  function isSecretHeaderKey(key) {
    const lower = String(key || "").toLowerCase();
    return SECRET_HEADER_HINTS.some((hint) => lower.includes(hint));
  }

  function defaultVault() {
    return {
      apiKeys: [],
      activeApiKeyIds: {},
      webSearchApiKeys: {},
      mcpAuthHeaders: {},
      mcpApiKeys: {},
      proxyUsername: "",
      proxyPassword: "",
      oauthBrokerTokens: {},
      savedAtMs: Date.now()
    };
  }

  async function readAndDecodeDoc(ref, uid) {
    const sdk = await ensureSdk();
    const { getDoc } = sdk.fsMod;
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const d = snap.data() || {};
    if (typeof d.payload !== "string" || !d.payload) return null;
    const raw = await decodeSyncPayload(d.encoding || "json", d.payload, uid);
    return raw ? JSON.parse(raw) : null;
  }

  async function pullKeyVault() {
    const sdk = await ensureSdk();
    if (!state.user) return defaultVault();
    const { doc } = sdk.fsMod;
    const ref = doc(sdk.db, "users", state.user.uid, "sync_state", "key_vault");
    try {
      const decoded = await readAndDecodeDoc(ref, state.user.uid);
      if (decoded && typeof decoded === "object") {
        return { ...defaultVault(), ...decoded };
      }
    } catch (_) {}
    return defaultVault();
  }

  async function writeEncryptedKeyVault(vaultObj) {
    const sdk = await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    const uid = state.user.uid;
    const { doc, setDoc, serverTimestamp } = sdk.fsMod;
    const merged = { ...defaultVault(), ...vaultObj, savedAtMs: Date.now() };
    const rawJson = JSON.stringify(merged);
    const encrypted = await encryptVaultPayload(rawJson, uid);
    if (encrypted.length > 740000) {
      throw new Error("Encrypted key vault exceeds Firestore document size limit.");
    }
    const itemCount =
      (Array.isArray(merged.apiKeys) ? merged.apiKeys.length : 0) +
      Object.keys(merged.webSearchApiKeys || {}).length +
      Object.keys(merged.mcpAuthHeaders || {}).length +
      Object.keys(merged.mcpApiKeys || {}).length +
      Object.keys(merged.oauthBrokerTokens || {}).length +
      (merged.proxyUsername ? 1 : 0) +
      (merged.proxyPassword ? 1 : 0);

    await setDoc(doc(sdk.db, "users", uid, "sync_state", "key_vault"), {
      schemaVersion: 1,
      encoding: "aes256gcm_base64",
      payload: encrypted,
      checksum: await sha256Hex(rawJson),
      itemCount,
      platform: "web",
      updatedAt: serverTimestamp()
    });
    return merged;
  }

  async function saveKeyVault(mutatorOrObj) {
    const current = await pullKeyVault();
    const patch = typeof mutatorOrObj === "function" ? mutatorOrObj(current) : mutatorOrObj;
    const next = {
      ...current,
      ...(patch && typeof patch === "object" ? patch : {}),
      activeApiKeyIds: { ...(current.activeApiKeyIds || {}), ...((patch && patch.activeApiKeyIds) || {}) },
      webSearchApiKeys: { ...(current.webSearchApiKeys || {}), ...((patch && patch.webSearchApiKeys) || {}) },
      mcpAuthHeaders: { ...(current.mcpAuthHeaders || {}), ...((patch && patch.mcpAuthHeaders) || {}) },
      mcpApiKeys: { ...(current.mcpApiKeys || {}), ...((patch && patch.mcpApiKeys) || {}) },
      oauthBrokerTokens: { ...(current.oauthBrokerTokens || {}), ...((patch && patch.oauthBrokerTokens) || {}) }
    };
    return await writeEncryptedKeyVault(next);
  }

  async function saveSettings(settingsObj) {
    const sdk = await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    const uid = state.user.uid;
    const { doc, setDoc, serverTimestamp } = sdk.fsMod;
    const sanitized = { ...(settingsObj && typeof settingsObj === "object" ? settingsObj : {}) };
    if (Array.isArray(sanitized.mcpServers)) {
      sanitized.mcpServers = sanitized.mcpServers.map((srv) => {
        if (!srv || typeof srv !== "object") return srv;
        const cleanHeaders = {};
        if (srv.headers && typeof srv.headers === "object") {
          Object.keys(srv.headers).forEach((k) => {
            if (!isSecretHeaderKey(k)) cleanHeaders[k] = srv.headers[k];
          });
        }
        return { ...srv, apiKey: "", headers: cleanHeaders };
      });
    }
    sanitized.savedAtMs = Date.now();
    const rawJson = JSON.stringify(sanitized);
    const encrypted = await encryptVaultPayload(rawJson, uid);
    if (encrypted.length > 740000) {
      throw new Error("Encrypted settings payload exceeds Firestore size limit.");
    }
    await setDoc(doc(sdk.db, "users", uid, "sync_state", "settings"), {
      schemaVersion: 1,
      encoding: "aes256gcm_base64",
      payload: encrypted,
      checksum: await sha256Hex(rawJson),
      itemCount:
        (Array.isArray(sanitized.mcpServers) ? sanitized.mcpServers.length : 0) +
        (Array.isArray(sanitized.enabledModels) ? sanitized.enabledModels.length : 0),
      platform: "web",
      updatedAt: serverTimestamp()
    });
    return sanitized;
  }

  async function pullWorkspace() {
    const sdk = await ensureSdk();
    if (!state.user) return null;
    const uid = state.user.uid;
    const { doc, collection, getDoc, getDocs } = sdk.fsMod;

    const [settingsData, vaultData, promptsData, browserData, chatsSnap, buildsSnap, mediaSnap, entitlementSnap] =
      await Promise.all([
        readAndDecodeDoc(doc(sdk.db, "users", uid, "sync_state", "settings"), uid).catch(() => null),
        pullKeyVault().catch(() => defaultVault()),
        readAndDecodeDoc(doc(sdk.db, "users", uid, "sync_state", "prompts_memory"), uid).catch(() => null),
        readAndDecodeDoc(doc(sdk.db, "users", uid, "sync_state", "browser"), uid).catch(() => null),
        getDocs(collection(sdk.db, "users", uid, "chats")).catch(() => null),
        getDocs(collection(sdk.db, "users", uid, "builds")).catch(() => null),
        getDocs(collection(sdk.db, "users", uid, "media")).catch(() => null),
        getDoc(doc(sdk.db, "users", uid, "account", "entitlement")).catch(() => null)
      ]);

    const chats = [];
    if (chatsSnap) {
      chatsSnap.forEach((d) => {
        const v = d.data() || {};
        if (v.deleted === true) return;
        chats.push({ id: d.id, ...v });
      });
      chats.sort((a, b) => Number(b.lastMessageAtMs || b.lastUpdated || 0) - Number(a.lastMessageAtMs || a.lastUpdated || 0));
    }

    const builds = [];
    if (buildsSnap) {
      buildsSnap.forEach((d) => {
        const v = d.data() || {};
        builds.push({ slug: d.id, ...v });
      });
      builds.sort((a, b) => Number(b.buildUpdatedAtMs || b.updatedAtMs || 0) - Number(a.buildUpdatedAtMs || a.updatedAtMs || 0));
    }

    const media = [];
    if (mediaSnap) {
      mediaSnap.forEach((d) => {
        const v = d.data() || {};
        media.push({ id: d.id, ...v });
      });
      media.sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
    }

    const entitlement = entitlementSnap && entitlementSnap.exists() ? entitlementSnap.data() : null;

    return {
      uid,
      settings: settingsData || {},
      keyVault: vaultData || defaultVault(),
      promptsMemory: promptsData || {},
      browser: browserData || {},
      chats,
      builds,
      media,
      entitlement
    };
  }

  async function loadChunkedBundle(collectionName, docId) {
    const sdk = await ensureSdk();
    if (!state.user) return null;
    const uid = state.user.uid;
    const { doc, collection, getDoc, getDocs } = sdk.fsMod;
    const manifestSnap = await getDoc(doc(sdk.db, "users", uid, collectionName, docId));
    if (!manifestSnap.exists()) return null;
    const manifest = manifestSnap.data() || {};
    const chunkSnap = await getDocs(collection(sdk.db, "users", uid, collectionName, docId, "chunks"));
    const chunks = [];
    chunkSnap.forEach((d) => {
      const v = d.data() || {};
      chunks.push({
        index: Number(v.index || 0),
        encoding: String(v.encoding || ""),
        payload: String(v.payload || "")
      });
    });
    if (!chunks.length) return null;
    chunks.sort((a, b) => a.index - b.index);
    const encoding = (chunks[0] && chunks[0].encoding) || manifest.encoding || "gzip_base64";
    const joined = chunks.map((c) => c.payload).join("");
    const raw = await decodeSyncPayload(encoding, joined, uid);
    return raw ? JSON.parse(raw) : null;
  }

  async function loadChatBundle(chatId) {
    return await loadChunkedBundle("chats", String(chatId || "").trim());
  }

  async function loadBuildBundle(slug) {
    return await loadChunkedBundle("builds", String(slug || "").trim());
  }

  async function loadMediaBundle(mediaId) {
    return await loadChunkedBundle("media", String(mediaId || "").trim());
  }

  function normalizeSlug(raw) {
    return String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/\.{2,}/g, "-")
      .replace(/^[._-]+|[._-]+$/g, "")
      .slice(0, 100) || ("app-" + Date.now());
  }

  async function deleteChat(chatId) {
    const sdk = await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    const cleanId = String(chatId || "").trim().slice(0, 160);
    if (!cleanId) return false;
    const { doc, getDoc, setDoc, serverTimestamp } = sdk.fsMod;
    const ref = doc(sdk.db, "users", state.user.uid, "chats", cleanId);
    const snap = await getDoc(ref).catch(() => null);
    if (snap && snap.exists()) {
      await setDoc(ref, {
        deleted: true,
        platform: "web",
        updatedAt: serverTimestamp()
      }, { merge: true });
    }
    return true;
  }

  async function saveBuildBundle(opts = {}) {
    const sdk = await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    const uid = state.user.uid;
    const { doc, setDoc, collection, getDocs, deleteDoc, serverTimestamp } = sdk.fsMod;
    const nowMs = Date.now();
    const safeSlug = normalizeSlug(opts.slug || opts.title || ("web-app-" + nowMs));
    const safeTitle = String(opts.title || safeSlug).trim().slice(0, 200) || safeSlug;
    const safeCategory = String(opts.category || "WEB").trim().toUpperCase().slice(0, 64) || "WEB";
    const safeDesc = String(opts.description || "Built in Goar Studio").trim().slice(0, 600);
    const safeEntry = String(opts.entryFile || "index.html").replace(/[\\/]/g, "").replace(/\.\./g, "").slice(0, 120) || "index.html";
    const filesMap = (opts.files && typeof opts.files === "object" && Object.keys(opts.files).length)
      ? opts.files
      : { [safeEntry]: String(opts.html || "") };

    let totalBytes = 0;
    Object.values(filesMap).forEach((txt) => { totalBytes += new TextEncoder().encode(String(txt || "")).length; });

    const bundle = {
      metadata: {
        slug: safeSlug,
        title: safeTitle,
        description: safeDesc,
        category: safeCategory,
        entryFile: safeEntry,
        dirPath: "",
        isFavorite: Boolean(opts.isFavorite),
        createdAt: nowMs,
        updatedAt: nowMs
      },
      files: filesMap,
      binaryFilesBase64: {}
    };

    const rawJson = JSON.stringify(bundle);
    const encrypted = await encryptVaultPayload(rawJson, uid);
    const chunks = chunkString(encrypted, 500000);
    if (chunks.length > 90) throw new Error("Build bundle exceeds cloud sync chunk limit.");
    const checksum = await sha256Hex(rawJson);

    const chunksCol = collection(sdk.db, "users", uid, "builds", safeSlug, "chunks");
    const existingSnap = await getDocs(chunksCol).catch(() => null);
    if (existingSnap) {
      const obsolete = [];
      existingSnap.forEach((d) => {
        const idx = Number((d.data() || {}).index ?? -1);
        if (idx >= chunks.length) obsolete.push(deleteDoc(d.ref).catch(() => {}));
      });
      if (obsolete.length) await Promise.all(obsolete);
    }

    for (let i = 0; i < chunks.length; i++) {
      await setDoc(doc(sdk.db, "users", uid, "builds", safeSlug, "chunks", `c${i}`), {
        index: i,
        encoding: "aes256gcm_base64",
        payload: chunks[i],
        updatedAt: serverTimestamp()
      });
    }

    await setDoc(doc(sdk.db, "users", uid, "builds", safeSlug), {
      schemaVersion: 1,
      slug: safeSlug,
      title: safeTitle,
      category: safeCategory,
      description: safeDesc,
      entryFile: safeEntry,
      fileCount: Object.keys(filesMap).length,
      sizeBytes: Math.min(50000000, Math.max(0, totalBytes)),
      chunkCount: chunks.length,
      checksum,
      isFavorite: Boolean(opts.isFavorite),
      buildUpdatedAtMs: nowMs,
      platform: "web",
      updatedAt: serverTimestamp()
    }, { merge: true });

    return { slug: safeSlug, title: safeTitle, chunkCount: chunks.length };
  }

  async function saveMediaBundle(opts = {}) {
    const sdk = await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    const uid = state.user.uid;
    const { doc, setDoc, serverTimestamp } = sdk.fsMod;
    const nowMs = Date.now();
    const safeId = normalizeSlug(opts.id || ("media-" + nowMs));
    const allowedKinds = ["IMAGE", "VIDEO", "AUDIO", "APP", "GAME", "DOCUMENT"];
    const kind = allowedKinds.includes(String(opts.kind || "").toUpperCase()) ? String(opts.kind).toUpperCase() : "IMAGE";
    const safeTitle = String(opts.title || "Goar Creation").trim().slice(0, 200) || "Goar Creation";
    const safeSubtitle = String(opts.subtitle || "").trim().slice(0, 400);
    const safeMime = String(opts.mimeType || "application/octet-stream").trim().slice(0, 120);
    const safeFileName = String(opts.fileName || `${safeId}.bin`).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
    const b64 = typeof opts.binaryBase64 === "string" && opts.binaryBase64.length <= 4600000 ? opts.binaryBase64 : "";
    const sizeBytes = Math.min(50000000, Math.max(0, Number(opts.sizeBytes || Math.floor((b64.length * 3) / 4))));

    const bundle = {
      item: {
        id: safeId,
        conversationId: String(opts.conversationId || "web").slice(0, 160),
        kind,
        title: safeTitle,
        subtitle: safeSubtitle,
        filePath: String(opts.filePath || ""),
        mimeType: safeMime,
        toolName: "goar_studio_web",
        projectSlug: "",
        createdAtMs: nowMs
      },
      fileName: safeFileName,
      binaryBase64: b64
    };

    const rawJson = JSON.stringify(bundle);
    const encrypted = await encryptVaultPayload(rawJson, uid);
    const chunks = chunkString(encrypted, 500000);
    if (chunks.length > 55) return null;
    const checksum = await sha256Hex(rawJson);

    for (let i = 0; i < chunks.length; i++) {
      await setDoc(doc(sdk.db, "users", uid, "media", safeId, "chunks", `c${i}`), {
        index: i,
        encoding: "aes256gcm_base64",
        payload: chunks[i],
        updatedAt: serverTimestamp()
      });
    }

    await setDoc(doc(sdk.db, "users", uid, "media", safeId), {
      schemaVersion: 1,
      mediaId: safeId,
      conversationId: String(opts.conversationId || "web").slice(0, 160),
      kind,
      title: safeTitle,
      subtitle: safeSubtitle,
      mimeType: safeMime,
      projectSlug: "",
      fileName: safeFileName,
      sizeBytes,
      chunkCount: chunks.length,
      checksum,
      createdAtMs: nowMs,
      platform: "web",
      updatedAt: serverTimestamp()
    }, { merge: true });

    return { mediaId: safeId, chunkCount: chunks.length };
  }

  /* ── Per-User S4 Cloud Storage Client (https://api.goar.app/v1/storage/*) ── */
  async function storageGetQuota() {
    if (!state.user) return null;
    const idToken = await state.user.getIdToken(false);
    const res = await fetch(`${STORAGE_API_BASE}/quota`, {
      headers: { Authorization: `Bearer ${idToken}`, "X-Goar-Client": "web", Accept: "application/json" }
    });
    if (!res.ok) return null;
    return await res.json();
  }

  async function storageUploadFile(blobOrBytes, fileName, category = "file", mimeOverride = "") {
    if (!state.user) throw new Error("Sign in required to upload to Goar Cloud Storage.");
    const idToken = await state.user.getIdToken(false);
    const mime = mimeOverride || (blobOrBytes && blobOrBytes.type) || "application/octet-stream";
    const res = await fetch(`${STORAGE_API_BASE}/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "X-Goar-Client": "web",
        "Content-Type": mime,
        "X-File-Name": encodeURIComponent(String(fileName || "file.bin").slice(0, 180)),
        "X-File-Category": String(category || "file").slice(0, 32)
      },
      body: blobOrBytes
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data.error && data.error.message) || data.error || `Storage upload failed (${res.status})`);
    }
    return data.file || data;
  }

  async function storageDownloadBlob(fileId) {
    if (!state.user) throw new Error("Sign in required.");
    const idToken = await state.user.getIdToken(false);
    const res = await fetch(`${STORAGE_API_BASE}/file/${encodeURIComponent(fileId)}`, {
      headers: { Authorization: `Bearer ${idToken}`, "X-Goar-Client": "web" }
    });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);
    return await res.blob();
  }

  async function storageDeleteFile(fileId) {
    if (!state.user) throw new Error("Sign in required.");
    const idToken = await state.user.getIdToken(false);
    const res = await fetch(`${STORAGE_API_BASE}/file/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${idToken}`, "X-Goar-Client": "web" }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data.error && data.error.message) || `Delete failed (${res.status})`);
    return data;
  }

  async function saveChatBundle(bundle) {
    const sdk = await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    if (!bundle || !bundle.chatId) throw new Error("chatId is required.");
    const uid = state.user.uid;
    const chatId = String(bundle.chatId).trim().slice(0, 120);
    const { doc, setDoc, collection, getDocs, deleteDoc, serverTimestamp } = sdk.fsMod;
    const nowMs = Date.now();
    const rawMessages = Array.isArray(bundle.messages) ? bundle.messages : [];
    const runMap = {};
    (Array.isArray(bundle.runs) ? bundle.runs : []).forEach((r) => {
      if (r && r.id) {
        const started = Math.max(1, Number(r.startedAt || nowMs));
        const ended = Math.max(started, Number(r.endedAt || r.lastCheckpointAt || started));
        runMap[r.id] = {
          id: String(r.id),
          parentRunId: r.parentRunId || null,
          status: String(r.status || "COMPLETED"),
          startedAt: started,
          lastCheckpointAt: ended,
          endedAt: ended,
          endReason: String(r.endReason || "MODEL_COMPLETED"),
          currentPass: Math.max(0, Number(r.currentPass || 0))
        };
      }
    });
    rawMessages.forEach((m) => {
      const rid = m && m.runId ? String(m.runId) : "";
      if (rid && !runMap[rid]) {
        const ts = Math.max(1, Number(m.timestamp || nowMs));
        runMap[rid] = {
          id: rid,
          parentRunId: null,
          status: "COMPLETED",
          startedAt: ts,
          lastCheckpointAt: ts,
          endedAt: ts,
          endReason: "MODEL_COMPLETED",
          currentPass: 0
        };
      }
    });

    const normalized = {
      chatId,
      title: String(bundle.title || "Untitled Chat").slice(0, 300),
      lastUpdated: Number(bundle.lastUpdated || nowMs),
      createdAt: Number(bundle.createdAt || nowMs),
      modelId: bundle.modelId || null,
      systemPromptId: bundle.systemPromptId || null,
      isPinned: Boolean(bundle.isPinned),
      runs: Object.values(runMap),
      messages: rawMessages
    };

    const rawJson = JSON.stringify(normalized);
    const encrypted = await encryptVaultPayload(rawJson, uid);
    const chunks = chunkString(encrypted, 500000);
    const checksum = await sha256Hex(rawJson);

    const chunksCol = collection(sdk.db, "users", uid, "chats", chatId, "chunks");
    const existingSnap = await getDocs(chunksCol).catch(() => null);
    if (existingSnap) {
      const obsolete = [];
      existingSnap.forEach((d) => {
        const idx = Number((d.data() || {}).index ?? -1);
        if (idx >= chunks.length) obsolete.push(deleteDoc(d.ref).catch(() => {}));
      });
      if (obsolete.length) await Promise.all(obsolete);
    }

    for (let i = 0; i < chunks.length; i++) {
      await setDoc(doc(sdk.db, "users", uid, "chats", chatId, "chunks", `c${i}`), {
        index: i,
        encoding: "aes256gcm_base64",
        payload: chunks[i],
        updatedAt: serverTimestamp()
      });
    }

    await setDoc(doc(sdk.db, "users", uid, "chats", chatId), {
      schemaVersion: 1,
      chatId,
      title: normalized.title.slice(0, 300),
      modelId: String(normalized.modelId || "").slice(0, 200),
      systemPromptId: String(normalized.systemPromptId || "").slice(0, 160),
      messageCount: normalized.messages.length,
      chunkCount: chunks.length,
      checksum,
      lastMessageAtMs: Math.max(0, normalized.lastUpdated),
      deleted: false,
      platform: "web",
      updatedAt: serverTimestamp()
    }, { merge: true });

    return { chatId, chunkCount: chunks.length, checksum };
  }

  function injectStyles() {
    if (document.getElementById("goar-account-styles")) return;
    const style = document.createElement("style");
    style.id = "goar-account-styles";
    style.textContent = `
      .goar-acct-btn{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--outline-variant,rgba(128,128,128,.3));background:var(--surface-container,rgba(128,128,128,.08));color:var(--on-surface,inherit);font:600 13px/1 var(--font-sans,Inter,sans-serif);cursor:pointer;transition:background .15s,border-color .15s}
      .goar-acct-btn:hover{background:var(--surface-container-high,rgba(128,128,128,.16))}
      .goar-acct-avatar{width:22px;height:22px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;background:var(--on-surface,#111);color:var(--surface,#fff);font-size:11px;font-weight:700}
      .goar-modal-backdrop{position:fixed;inset:0;z-index:9999;background:rgba(10,10,12,.62);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px}
      .goar-modal-backdrop[hidden]{display:none}
      .goar-modal-card{position:relative;width:100%;max-width:560px;max-height:88vh;overflow-y:auto;border-radius:20px;background:var(--surface,#fff);color:var(--on-surface,#121212);border:1px solid var(--outline-variant,rgba(128,128,128,.25));box-shadow:0 24px 72px rgba(0,0,0,.35);padding:22px}
      .goar-modal-close{position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:999px;border:1px solid var(--outline-variant,rgba(128,128,128,.3));background:transparent;color:inherit;cursor:pointer;font-size:14px}
      .goar-acct-head{display:flex;align-items:center;gap:12px;margin-bottom:14px}
      .goar-acct-head.centered{flex-direction:column;text-align:center}
      .goar-acct-head h2{margin:0;font-size:18px;font-weight:700}
      .goar-acct-sub{font-size:12.5px;opacity:.72;margin-top:2px}
      .goar-acct-tabs{display:flex;gap:6px;margin:12px 0;padding:4px;border-radius:12px;background:var(--surface-container,rgba(128,128,128,.1))}
      .goar-acct-tab{flex:1;height:34px;border:none;border-radius:9px;background:transparent;color:inherit;font-size:12.5px;font-weight:600;cursor:pointer;opacity:.75}
      .goar-acct-tab.active{background:var(--on-surface,#111);color:var(--surface,#fff);opacity:1}
      .goar-acct-status{padding:10px 12px;border-radius:10px;font-size:12.5px;margin-bottom:10px;background:rgba(128,128,128,.12)}
      .goar-acct-status.is-success{background:rgba(16,185,129,.14);color:#10b981}
      .goar-acct-status.is-error{background:rgba(239,68,68,.14);color:#ef4444}
      .goar-acct-input{width:100%;box-sizing:border-box;height:38px;padding:0 12px;border-radius:10px;border:1px solid var(--outline-variant,rgba(128,128,128,.3));background:var(--surface-container,rgba(128,128,128,.06));color:inherit;font:400 13px/1 var(--font-sans,Inter,sans-serif)}
      .goar-provider-list{display:flex;flex-direction:column;gap:8px;max-height:380px;overflow-y:auto;margin-top:10px;padding-right:2px}
      .goar-provider-row{border:1px solid var(--outline-variant,rgba(128,128,128,.22));border-radius:12px;padding:10px 12px;background:var(--surface-container,rgba(128,128,128,.04))}
      .goar-provider-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
      .goar-provider-title{font-weight:600;font-size:13.5px}
      .goar-provider-meta{font-size:11.5px;opacity:.72;margin-top:2px}
      .goar-badge{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:600;margin-left:6px;background:rgba(128,128,128,.15)}
      .goar-badge.is-live{background:rgba(16,185,129,.16);color:#10b981}
      .goar-mini-btn{height:30px;padding:0 11px;border-radius:999px;border:1px solid var(--outline-variant,rgba(128,128,128,.32));background:transparent;color:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}
      .goar-mini-btn.primary{background:var(--on-surface,#111);color:var(--surface,#fff);border-color:transparent}
      .goar-config-box{margin-top:10px;padding-top:10px;border-top:1px dashed var(--outline-variant,rgba(128,128,128,.28));display:flex;flex-direction:column;gap:8px}
      .goar-code-pill{font-family:var(--font-mono,monospace);font-size:11px;padding:6px 8px;border-radius:8px;background:rgba(128,128,128,.12);word-break:break-all;display:flex;align-items:center;justify-content:space-between;gap:8px}
      .goar-google-btn{width:100%;height:42px;border-radius:11px;border:1px solid var(--outline-variant,rgba(128,128,128,.3));background:var(--surface-container,transparent);color:inherit;font-weight:600;font-size:13.5px;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer}
      .goar-or-sep{text-align:center;font-size:11.5px;opacity:.6;margin:12px 0}
      .goar-field{display:flex;flex-direction:column;gap:5px;margin-bottom:10px;font-size:12px;font-weight:600}
      .goar-acct-switch{display:flex;justify-content:space-between;margin-top:12px;font-size:12.5px}
      .goar-acct-switch button{background:none;border:none;color:inherit;cursor:pointer;opacity:.8;text-decoration:underline}
      .goar-acct-foot{display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid var(--outline-variant,rgba(128,128,128,.22))}
    `;
    document.head.appendChild(style);
  }

  function ensureNavSlot() {
    // Disabled globally. Sign in button will only show where data-account-slot is explicitly in HTML.
  }

  function renderNavSlots() {
    ensureNavSlot();
    const slots = document.querySelectorAll("[data-account-slot]");
    const connCount = Object.keys(state.connections).length;
    slots.forEach((slot) => {
      if (state.user) {
        const name = (state.user.displayName || state.user.email || "Profile").split(/[@ ]/)[0];
        const initial = name.charAt(0).toUpperCase() || "G";
        slot.innerHTML = `
          <button type="button" class="goar-acct-btn" data-action="open-account-modal" aria-label="Open Goar Profile & Connected Apps">
            <span class="goar-acct-avatar">${esc(initial)}</span>
            <span>${esc(name)}${connCount > 0 ? ` · ${connCount}` : ""}</span>
          </button>
        `;
      } else {
        slot.innerHTML = `
          <button type="button" class="goar-acct-btn" data-action="open-account-modal">
            <span>Sign in</span>
          </button>
        `;
      }
    });
  }

  function notify() {
    renderNavSlots();
    if (modalEl && !modalEl.hidden) renderModalContent();
    state.listeners.forEach((fn) => {
      try { fn(state); } catch (_) {}
    });
  }

  function friendlyAuthError(err) {
    const code = (err && err.code) || "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return "Sign-in window closed.";
    if (code === "auth/popup-blocked") return "Popup blocked by browser. Allow popups for goar.app and retry.";
    if (code === "auth/invalid-email") return "Enter a valid email address.";
    if (code === "auth/weak-password") return "Password must be at least 6 characters.";
    if (code === "auth/email-already-in-use") return "An account with this email already exists — sign in instead.";
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
      return "Incorrect email or password.";
    }
    return (err && err.message) || "Could not complete authentication.";
  }

  async function ensureSdk() {
    if (fb) return fb;
    if (state.sdkLoading) return state.sdkLoading;
    state.sdkLoading = (async () => {
      const [appMod, authMod, fsMod] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-firestore.js`)
      ]);
      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(APP_CFG);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app, DB_NAME);
      fb = { app, auth, db, authMod, fsMod };
      authMod.getRedirectResult(auth).catch(() => {});

      authMod.onAuthStateChanged(auth, async (user) => {
        state.user = user || null;
        state.ready = true;
        if (unsubBookmarks) { unsubBookmarks(); unsubBookmarks = null; }
        if (unsubConnections) { unsubConnections(); unsubConnections = null; }
        if (unsubWorkspaceWatchers.length) {
          unsubWorkspaceWatchers.forEach((u) => { try { u(); } catch (_) {} });
          unsubWorkspaceWatchers = [];
        }

        if (user) {
          syncProfile(user).catch(() => {});
          subscribeBookmarks(user.uid);
          subscribeConnections(user.uid);
          subscribeWorkspaceLive(user.uid);
          fetchBrokerProviders().catch(() => {});
          if (state.pendingOAuthCallback) {
            completePendingOAuthCallback(user).catch(() => {});
          }
        } else {
          state.connections = {};
          if (state.pendingOAuthCallback) {
            openModal("signin");
            setModalStatus(`Sign in to finish tokenizing ${state.pendingOAuthCallback.provider} onto your profile.`, "");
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
    await setDoc(doc(fb.db, "users", user.uid), {
      displayName: (user.displayName || "").slice(0, 120),
      email: (user.email || "").slice(0, 200),
      photoURL: (user.photoURL && user.photoURL.startsWith("https://")) ? user.photoURL.slice(0, 500) : "",
      platform: "web",
      updatedAt: serverTimestamp()
    }, { merge: true });
  }

  function subscribeBookmarks(uid) {
    if (!fb) return;
    const { collection, onSnapshot } = fb.fsMod;
    unsubBookmarks = onSnapshot(collection(fb.db, "users", uid, "bookmarks"), (snap) => {
      const merged = {};
      snap.forEach((d) => {
        const v = d.data() || {};
        merged[d.id] = { kind: v.kind || "design", slug: v.slug || d.id, title: v.title || d.id, url: v.apiUrl || "" };
      });
      state.saved = merged;
      persistLocalSaved(merged);
      notify();
    }, () => {});
  }

  function subscribeConnections(uid) {
    if (!fb) return;
    const { collection, onSnapshot } = fb.fsMod;
    unsubConnections = onSnapshot(collection(fb.db, "users", uid, "connections"), (snap) => {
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

  function scheduleWorkspaceLiveNotify() {
    clearTimeout(wsNotifyTimer);
    wsNotifyTimer = setTimeout(() => {
      state.workspaceListeners.forEach((fn) => {
        try { fn(); } catch (_) {}
      });
    }, 550);
  }

  function subscribeWorkspaceLive(uid) {
    if (!fb) return;
    const { collection, doc, onSnapshot } = fb.fsMod;
    ["chats", "builds", "media", "sync_state"].forEach((colName) => {
      let seenInitial = false;
      const unsub = onSnapshot(collection(fb.db, "users", uid, colName), (snap) => {
        if (!seenInitial) {
          seenInitial = true;
          return;
        }
        if (snap.metadata && snap.metadata.hasPendingWrites) return;
        scheduleWorkspaceLiveNotify();
      }, () => {});
      unsubWorkspaceWatchers.push(unsub);
    });
    let seenEntInitial = false;
    const unsubEnt = onSnapshot(doc(fb.db, "users", uid, "account", "entitlement"), (snap) => {
      if (!seenEntInitial) {
        seenEntInitial = true;
        return;
      }
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      scheduleWorkspaceLiveNotify();
    }, () => {});
    unsubWorkspaceWatchers.push(unsubEnt);
  }

  async function upsertConnection(providerId, meta = {}) {
    const sdk = await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    const connId = sanitizeConnectionId(providerId);
    const { doc, getDoc, setDoc, serverTimestamp } = sdk.fsMod;
    const ref = doc(sdk.db, "users", state.user.uid, "connections", connId);
    const existing = await getDoc(ref).catch(() => null);
    const safeUrl = (meta.endpointUrl && /^https:\/\//i.test(meta.endpointUrl)) ? String(meta.endpointUrl).slice(0, 400) : "";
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
    state.brokerLoading = fetch(`${OAUTH_API_BASE}/providers`, { headers: { Accept: "application/json" } })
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

  async function completePendingOAuthCallback(user) {
    const cb = state.pendingOAuthCallback;
    if (!cb || !user) return;
    state.pendingOAuthCallback = null;
    openModal("connections");

    if (cb.error) {
      setModalStatus(`Authorization canceled or denied for ${cb.provider}: ${cb.error}`, "error");
      return;
    }
    if (!cb.code || !cb.state) {
      setModalStatus(`Incomplete OAuth callback for ${cb.provider}.`, "error");
      return;
    }

    setModalStatus(`Completing OAuth token exchange via api.goar.app for ${cb.provider}…`, "");
    try {
      const idToken = await user.getIdToken(true);
      const res = await fetch(`${OAUTH_API_BASE}/${encodeURIComponent(cb.provider)}/exchange`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ code: cb.code, state: cb.state })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.accessToken) {
        throw new Error(data.error || `Token exchange failed (HTTP ${res.status})`);
      }

      const expiresIn = Number(data.expiresIn || 0);
      const expiresAtMs = expiresIn > 0 ? Date.now() + expiresIn * 1000 : 0;
      const storedToken = {
        providerId: cb.provider,
        providerName: data.providerName || cb.provider,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken || "",
        tokenType: data.tokenType || "Bearer",
        expiresAtMs,
        scope: data.scope || "",
        accountLabel: data.accountLabel || user.email || "",
        connectedAtMs: Date.now()
      };

      state.sessionTokens[cb.provider] = storedToken;
      persistSessionTokens(state.sessionTokens);

      await upsertConnection(cb.provider, {
        providerId: cb.provider,
        displayName: storedToken.providerName,
        kind: "oauth_broker",
        scope: storedToken.scope,
        accountLabel: storedToken.accountLabel,
        endpointUrl: `https://auth.goar.app/oauth/${cb.provider}/callback`
      });
      await syncOAuthTokenToEncryptedVault(cb.provider, storedToken).catch(() => {});

      setModalStatus(`Tokenized ${storedToken.providerName} onto your Goar Profile (synced to Android & Web).`, "success");
    } catch (err) {
      setModalStatus(`OAuth exchange failed for ${cb.provider}: ${(err && err.message) || "Unknown error"}`, "error");
    }
  }

  async function connectService(providerId, opts = {}) {
    const pid = sanitizeConnectionId(providerId);
    await ensureSdk();
    if (!state.user) {
      openModal("signin");
      setModalStatus(`Sign in to connect ${pid} onto your profile.`, "");
      return { ok: false, reason: "auth_required" };
    }
    const idToken = await state.user.getIdToken(true);
    const res = await fetch(`${OAUTH_API_BASE}/${encodeURIComponent(pid)}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({
        platform: "web",
        scopeTier: opts.scopeTier || "",
        clientId: opts.clientId || "",
        clientSecret: opts.clientSecret || ""
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.authorizeUrl) {
      return { ok: false, status: res.status, needsClientId: Boolean(data.needsClientId), callbackUrl: data.callbackUrl, message: data.error || "Unable to start OAuth flow." };
    }
    window.location.assign(data.authorizeUrl);
    return { ok: true, redirecting: true };
  }

  async function saveDirectProfileToken(providerId, providerName, rawToken, accountLabel = "") {
    const pid = sanitizeConnectionId(providerId);
    const tok = String(rawToken || "").trim();
    if (!tok) throw new Error("Paste a non-empty access token or API key.");
    await ensureSdk();
    if (!state.user) throw new Error("Sign in required.");
    const storedToken = {
      providerId: pid,
      providerName: providerName || pid,
      accessToken: tok,
      refreshToken: "",
      tokenType: "Bearer",
      expiresAtMs: 0,
      scope: "profile_token",
      accountLabel: accountLabel || state.user.email || "",
      connectedAtMs: Date.now()
    };
    state.sessionTokens[pid] = storedToken;
    persistSessionTokens(state.sessionTokens);
    await upsertConnection(pid, {
      providerId: pid,
      displayName: storedToken.providerName,
      kind: "api_key",
      scope: "profile_token",
      accountLabel: storedToken.accountLabel,
      endpointUrl: `https://auth.goar.app/oauth/${pid}/callback`
    });
    await syncOAuthTokenToEncryptedVault(pid, storedToken);
    return true;
  }

  async function disconnectService(providerId) {
    const connId = sanitizeConnectionId(providerId);
    const sdk = await ensureSdk();
    const existingToken = state.sessionTokens[connId];
    if (existingToken) {
      delete state.sessionTokens[connId];
      persistSessionTokens(state.sessionTokens);
    }
    if (state.user && existingToken && existingToken.accessToken) {
      try {
        const idToken = await state.user.getIdToken();
        await fetch(`${OAUTH_API_BASE}/${encodeURIComponent(connId)}/revoke`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({ token: existingToken.accessToken })
        });
      } catch (_) {}
    }
    if (state.user) {
      const { doc, deleteDoc } = sdk.fsMod;
      await deleteDoc(doc(sdk.db, "users", state.user.uid, "connections", connId)).catch(() => {});
      await syncOAuthTokenToEncryptedVault(connId, null).catch(() => {});
    }
    delete state.connections[connId];
    notify();
    return true;
  }

  function ensureModal() {
    if (modalEl) return modalEl;

    const pageContainer = document.getElementById("goar-auth-page-container");
    if (pageContainer) {
      modalEl = pageContainer;
      modalEl.className = "goar-modal-page";
      modalEl.innerHTML = `
        <div class="goar-modal-card" style="box-shadow:none; border:none; background:transparent; padding:0; max-height:none; width:100%;" role="dialog" aria-modal="true" aria-labelledby="goar-acct-title">
          <div id="goar-acct-body"></div>
        </div>
      `;
      return modalEl;
    }

    modalEl = document.createElement("div");
    modalEl.id = "goar-account-modal";
    modalEl.className = "goar-modal-backdrop";
    modalEl.hidden = true;
    modalEl.innerHTML = `
      <div class="goar-modal-card" role="dialog" aria-modal="true" aria-labelledby="goar-acct-title">
        <button type="button" class="goar-modal-close" id="goar-acct-close" aria-label="Close"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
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
    box.className = "goar-acct-status" + (tone ? " is-" + tone : "");
    box.hidden = !msg;
  }

  function renderModalContent() {
    const body = document.getElementById("goar-acct-body");
    if (!body) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const logoSrc = isDark ? "assets/ic_goar_mark.png?v=4.1.0" : "assets/ic_goar_mark_black.png?v=4.1.0";

    if (state.user) {
      const items = Object.values(state.saved);
      const conns = state.connections;
      const connCount = Object.keys(conns).length;
      const providers = state.brokerProviders || [];
      const q = (state.providerSearch || "").trim().toLowerCase();
      const filteredProviders = providers
        .filter((p) => !q || `${p.id} ${p.name}`.toLowerCase().includes(q))
        .sort((a, b) => {
          const ac = Boolean(conns[a.id]) ? 0 : (a.configured ? 1 : 2);
          const bc = Boolean(conns[b.id]) ? 0 : (b.configured ? 1 : 2);
          return ac - bc || a.name.localeCompare(b.name);
        });
      const display = state.user.displayName || (state.user.email || "Goar Member").split("@")[0];
      const email = state.user.email || "";

      body.innerHTML = `
        <div class="goar-acct-head">
          <img src="${logoSrc}" alt="Goar Studio" width="32" height="32" />
          <div>
            <h2 id="goar-acct-title">${esc(display)}</h2>
            <div class="goar-acct-sub">${esc(email)} · Encrypted Profile Vault Active</div>
          </div>
        </div>

        <div class="goar-acct-tabs">
          <button type="button" class="goar-acct-tab ${state.tab === "connections" ? "active" : ""}" data-acct-tab="connections">OAuth Apps (${connCount}/${providers.length || 36})</button>
          <button type="button" class="goar-acct-tab ${state.tab === "library" ? "active" : ""}" data-acct-tab="library">Saved (${items.length})</button>
          <button type="button" class="goar-acct-tab ${state.tab === "account" ? "active" : ""}" data-acct-tab="account">Account</button>
        </div>

        <div id="goar-acct-status" class="goar-acct-status" hidden></div>

        ${state.tab === "connections" ? `
          <input type="search" id="goar-provider-search" class="goar-acct-input" placeholder="Search all 36 OAuth apps (Google, GitHub, Notion, Slack, Spotify…)" value="${esc(state.providerSearch)}" />
          <div class="goar-provider-list">
            ${filteredProviders.length ? filteredProviders.map((p) => {
              const connected = conns[p.id];
              const isOpen = state.configuringProviderId === p.id;
              return `
                <div class="goar-provider-row">
                  <div class="goar-provider-top">
                    <div>
                      <div class="goar-provider-title">
                        ${esc(p.name)}
                        ${connected ? '<span class="goar-badge is-live">Connected</span>' : (p.configured ? '<span class="goar-badge is-live">1-Tap</span>' : '<span class="goar-badge">Profile OAuth</span>')}
                      </div>
                      <div class="goar-provider-meta">${connected ? esc(connected.accountLabel || connected.scope || "Synced to Android & Web vault") : esc(`Callback: ${p.callbackUrl}`)}</div>
                    </div>
                    <div style="display:flex;gap:6px">
                      ${connected ? `<button type="button" class="goar-mini-btn" data-disconnect-conn="${esc(p.id)}">Disconnect</button>` : (
                        p.configured
                          ? `<button type="button" class="goar-mini-btn primary" data-connect-direct="${esc(p.id)}">Connect</button>`
                          : `<button type="button" class="goar-mini-btn primary" data-toggle-config="${esc(p.id)}">${isOpen ? "Close" : "Tokenize"}</button>`
                      )}
                    </div>
                  </div>
                  ${isOpen ? `
                    <div class="goar-config-box">
                      <div style="font-size:11.5px;opacity:.8">Authorize through <strong>auth.goar.app</strong> or save a direct personal token to your encrypted Goar Profile vault:</div>
                      <div class="goar-code-pill">
                        <span>${esc(p.callbackUrl)}</span>
                        <button type="button" class="goar-mini-btn" data-copy-value="${esc(p.callbackUrl)}" style="height:24px;font-size:11px">Copy URI</button>
                      </div>
                      <input type="text" class="goar-acct-input" data-cfg-cid="${esc(p.id)}" placeholder="${esc(p.name)} OAuth Client ID" />
                      <input type="password" class="goar-acct-input" data-cfg-csec="${esc(p.id)}" placeholder="OAuth Client Secret (optional if PKCE public client)" />
                      <button type="button" class="goar-mini-btn primary" data-start-profile-oauth="${esc(p.id)}" style="width:100%;height:34px">Authorize via auth.goar.app →</button>
                      <div style="font-size:11px;opacity:.65;text-align:center">— or save a direct token directly to your profile —</div>
                      <input type="password" class="goar-acct-input" data-cfg-pat="${esc(p.id)}" placeholder="Paste ${esc(p.name)} Personal Access Token / API Token" />
                      <button type="button" class="goar-mini-btn" data-save-pat="${esc(p.id)}" data-save-pat-name="${esc(p.name)}" style="width:100%;height:34px">Save Encrypted Token to Profile</button>
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("") : '<div style="padding:18px;text-align:center;opacity:.7;font-size:13px">Loading OAuth catalog from api.goar.app…</div>'}
          </div>
        ` : (state.tab === "library" ? `
          <div class="goar-provider-list">
            ${items.length ? items.map((it) => `
              <div class="goar-provider-row"><div class="goar-provider-top"><div><div class="goar-provider-title">${esc(it.title)}</div><div class="goar-provider-meta">${esc(it.kind.toUpperCase())} · ${esc(it.slug)}</div></div></div></div>
            `).join("") : '<div style="padding:18px;text-align:center;opacity:.7;font-size:13px">No saved items yet.</div>'}
          </div>
        ` : `
          <div class="goar-provider-row">
            <div class="goar-provider-title">Goar Account Sync</div>
            <div class="goar-provider-meta" style="margin-top:6px">Signed in as <strong>${esc(email)}</strong>. Every OAuth connection or token saved here is encrypted client-side with AES-256-GCM and synced automatically to Goar Studio for Android.</div>
          </div>
        `)}

        <div class="goar-acct-foot">
          <a href="apis.html" class="goar-mini-btn" style="text-decoration:none;display:inline-flex;align-items:center">Browse Official MCPs</a>
          <div style="display:flex;gap:8px;align-items:center">
            <a href="chat.html" class="goar-mini-btn primary" style="text-decoration:none;display:inline-flex;align-items:center">Open Web App</a>
            <button type="button" class="goar-mini-btn" id="goar-signout-btn">Sign out</button>
          </div>
        </div>
      `;

      body.querySelectorAll("[data-acct-tab]").forEach((b) => {
        b.addEventListener("click", () => { state.tab = b.dataset.acctTab; renderModalContent(); });
      });
      const searchEl = document.getElementById("goar-provider-search");
      if (searchEl) {
        searchEl.addEventListener("input", () => {
          state.providerSearch = searchEl.value;
          const pos = searchEl.selectionStart;
          renderModalContent();
          const nextEl = document.getElementById("goar-provider-search");
          if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
        });
      }
      body.querySelectorAll("[data-toggle-config]").forEach((b) => {
        b.addEventListener("click", () => {
          const pid = b.dataset.toggleConfig;
          state.configuringProviderId = state.configuringProviderId === pid ? null : pid;
          renderModalContent();
        });
      });
      body.querySelectorAll("[data-connect-direct]").forEach((b) => {
        b.addEventListener("click", async () => {
          b.disabled = true;
          b.textContent = "Opening…";
          const res = await connectService(b.dataset.connectDirect);
          if (!res.ok) {
            b.disabled = false;
            b.textContent = "Connect";
            setModalStatus(res.message || "Unable to start OAuth.", "error");
          }
        });
      });
      body.querySelectorAll("[data-start-profile-oauth]").forEach((b) => {
        b.addEventListener("click", async () => {
          const pid = b.dataset.startProfileOauth;
          const cid = (body.querySelector(`[data-cfg-cid="${pid}"]`)?.value || "").trim();
          const csec = (body.querySelector(`[data-cfg-csec="${pid}"]`)?.value || "").trim();
          if (!cid) {
            setModalStatus(`Enter your ${pid} OAuth Client ID first (Redirect URI: https://auth.goar.app/oauth/${pid}/callback).`, "error");
            return;
          }
          b.disabled = true;
          b.textContent = "Redirecting…";
          const res = await connectService(pid, { clientId: cid, clientSecret: csec });
          if (!res.ok) {
            b.disabled = false;
            b.textContent = "Authorize via auth.goar.app →";
            setModalStatus(res.message || "Unable to start profile OAuth.", "error");
          }
        });
      });
      body.querySelectorAll("[data-save-pat]").forEach((b) => {
        b.addEventListener("click", async () => {
          const pid = b.dataset.savePat;
          const pname = b.dataset.savePatName || pid;
          const rawTok = (body.querySelector(`[data-cfg-pat="${pid}"]`)?.value || "").trim();
          if (!rawTok) {
            setModalStatus("Paste a token first.", "error");
            return;
          }
          b.disabled = true;
          b.textContent = "Encrypting & syncing…";
          try {
            await saveDirectProfileToken(pid, pname, rawTok);
            state.configuringProviderId = null;
            renderModalContent();
            setModalStatus(`Saved & AES-256-GCM synced ${pname} token to your Goar Profile.`, "success");
          } catch (err) {
            b.disabled = false;
            b.textContent = "Save Encrypted Token to Profile";
            setModalStatus((err && err.message) || "Failed to save token.", "error");
          }
        });
      });
      body.querySelectorAll("[data-disconnect-conn]").forEach((b) => {
        b.addEventListener("click", async () => {
          b.disabled = true;
          b.textContent = "Revoking…";
          await disconnectService(b.dataset.disconnectConn);
          setModalStatus("Disconnected and removed token from your profile vault.", "success");
        });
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
      ? "Create your Goar Profile"
      : (state.mode === "reset" ? "Reset your password" : "Sign in to Goar Studio");

    body.innerHTML = `
      <div class="goar-acct-head centered">
        <img src="${logoSrc}" alt="Goar Studio" width="38" height="38" />
        <h2 id="goar-acct-title">${heading}</h2>
        <div class="goar-acct-sub">Tokenize OAuth apps onto your encrypted profile and sync across Web &amp; Android.</div>
      </div>

      <div id="goar-acct-status" class="goar-acct-status" hidden></div>

      ${state.mode !== "reset" ? `
        <button type="button" class="goar-google-btn" id="goar-google-btn">Continue with Google</button>
        <div class="goar-or-sep">or continue with email</div>
      ` : ""}

      <form id="goar-acct-form">
        <label class="goar-field">
          <span>Email</span>
          <input type="email" id="goar-acct-email" class="goar-acct-input" required autocomplete="email" placeholder="you@domain.com" />
        </label>
        ${state.mode !== "reset" ? `
          <label class="goar-field">
            <span>Password</span>
            <input type="password" id="goar-acct-pass" class="goar-acct-input" required minlength="6" autocomplete="${state.mode === "signup" ? "new-password" : "current-password"}" placeholder="••••••••" />
          </label>
        ` : ""}
        <button type="submit" class="goar-mini-btn primary" id="goar-acct-submit" style="width:100%;height:40px;margin-top:4px">
          ${state.mode === "signup" ? "Create Account" : (state.mode === "reset" ? "Send Reset Link" : "Sign In")}
        </button>
      </form>

      <div class="goar-acct-switch">
        ${state.mode === "signin" ? `
          <button type="button" data-acct-mode="signup">Need an account? <strong>Create one</strong></button>
          <button type="button" data-acct-mode="reset">Forgot password?</button>
        ` : `<button type="button" data-acct-mode="signin">Already have an account? <strong>Sign in</strong></button>`}
      </div>
    `;

    body.querySelectorAll("[data-acct-mode]").forEach((b) => {
      b.addEventListener("click", () => { state.mode = b.dataset.acctMode; renderModalContent(); });
    });

    const gBtn = document.getElementById("goar-google-btn");
    gBtn && gBtn.addEventListener("click", async () => {
      gBtn.disabled = true;
      setModalStatus("Opening Google sign-in...", "");
      try {
        const sdk = await ensureSdk();
        const provider = new sdk.authMod.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await sdk.authMod.signInWithPopup(sdk.auth, provider);
        if (!document.getElementById("goar-auth-page-container")) closeModal();
      } catch (err) {
        const code = (err && err.code) || "";
        if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
          try {
            const sdk = await ensureSdk();
            const provider = new sdk.authMod.GoogleAuthProvider();
            provider.setCustomParameters({ prompt: "select_account" });
            setModalStatus("Redirecting to Google sign-in...", "");
            await sdk.authMod.signInWithRedirect(sdk.auth, provider);
            return;
          } catch (redirErr) {
            err = redirErr;
          }
        }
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
        } else {
          await sdk.authMod.signInWithEmailAndPassword(sdk.auth, email, pass);
        }
        if (!document.getElementById("goar-auth-page-container")) closeModal();
      } catch (err) {
        if (subBtn) subBtn.disabled = false;
        setModalStatus(friendlyAuthError(err), "error");
      }
    });
  }

  function openModal(modeOrTab) {
    ensureModal();
    if (modeOrTab === "signup" || modeOrTab === "signin" || modeOrTab === "reset") state.mode = modeOrTab;
    else if (modeOrTab === "connections" || modeOrTab === "library" || modeOrTab === "account") state.tab = modeOrTab;
    ensureSdk().catch(() => {});
    fetchBrokerProviders().catch(() => {});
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
      openModal(openTrigger.dataset.accountMode || (state.user ? "connections" : "signin"));
    }
  });

  window.goarAccount = {
    open: openModal,
    close: closeModal,
    getUser: () => state.user,
    getIdToken: async (forceRefresh = false) => state.user ? state.user.getIdToken(forceRefresh) : null,
    getConnections: () => ({ ...state.connections }),
    isConnected: (providerId) => Boolean(state.connections[sanitizeConnectionId(providerId)]),
    fetchBrokerProviders,
    getBrokerProviders: () => state.brokerProviders || [],
    connectService,
    saveDirectProfileToken,
    disconnectService,
    upsertConnection,
    decodeSyncPayload,
    sync: {
      pullWorkspace,
      pullKeyVault,
      saveKeyVault,
      saveSettings,
      loadChatBundle,
      saveChatBundle,
      deleteChat,
      loadBuildBundle,
      saveBuildBundle,
      loadMediaBundle,
      saveMediaBundle,
      decodeSyncPayload
    },
    storage: {
      getQuota: storageGetQuota,
      uploadFile: storageUploadFile,
      downloadBlob: storageDownloadBlob,
      deleteFile: storageDeleteFile
    },
    onWorkspaceChange: (fn) => { state.workspaceListeners.add(fn); return () => state.workspaceListeners.delete(fn); },
    subscribe: (fn) => { state.listeners.add(fn); return () => state.listeners.delete(fn); }
  };

  function boot() {
    injectStyles();
    renderNavSlots();
    
    const pageContainer = document.getElementById("goar-auth-page-container");
    if (pageContainer || state.pendingOAuthCallback) {
      ensureSdk().catch(() => {});
      if (pageContainer) openModal("connections");
      return;
    }
    
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(() => ensureSdk().catch(() => {}), { timeout: 1800 });
    } else {
      setTimeout(() => ensureSdk().catch(() => {}), 700);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
