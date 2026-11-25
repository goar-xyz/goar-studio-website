/* ============================================================================
 * GOAR STUDIO WEBSITE — FIREBASE AUTH + CLOUD FIRESTORE SYNC (Modular SDK v11)
 * Project: goar-aa17f (https://goar-aa17f.firebaseapp.com)
 *
 * Features:
 *   - Google Sign-In, Email/Password Sign-In & Sign-Up, Instant Guest (Anonymous)
 *   - Cloud-Synced Bookmarks (`users/{uid}/bookmarks/{kind}_{slug}`) with offline
 *     localStorage mirror & bidirectional merge upon login
 *   - Community Catalog Submissions (`submissions/{autoId}`) matching firestore.rules
 *   - Architectural Monochrome Frosted-Glass Account & Saved Library Modal
 * ============================================================================ */

(function () {
  const DEFAULT_FIREBASE_CONFIG = {
    apiKey: "AIzaSyDS4gjANvPa4YrPqwyu2WVMKCh-LKxWY-4",
    authDomain: "gen-lang-client-0394515538.firebaseapp.com",
    databaseURL: "https://gen-lang-client-0394515538-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "gen-lang-client-0394515538",
    storageBucket: "gen-lang-client-0394515538.firebasestorage.app",
    messagingSenderId: "643070442465",
    appId: "1:643070442465:web:e34c1ee5dd34f37da970a0",
    measurementId: "G-0LSX2P657V"
  };
  const FIRESTORE_DB_ID = "ai-studio-android-goarstud-abf1f0f1-bb46-4591-8e89-93744c5cc5e7";

  const LOCAL_BOOKMARKS_KEY = "goar_hub_bookmarks_v1";
  const SDK_VER = "11.6.0";
  const VALID_KINDS = new Set(["skill", "design", "api", "mcp"]);

  const esc = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  function makeBookmarkId(kind, slug) {
    const clean = `${kind}_${slug}`.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 150);
    return clean || "item_default";
  }

  function loadLocalBookmarks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LOCAL_BOOKMARKS_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveLocalBookmarks(map) {
    try {
      localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  const state = {
    ready: false,
    sdkError: null,
    app: null,
    auth: null,
    db: null,
    fb: null,
    user: null,
    bookmarks: loadLocalBookmarks(),
    unsubBookmarks: null,
    listeners: new Set(),
    modalTab: "saved"
  };

  function emit() {
    updateNavButtons();
    refreshBookmarkButtons();
    if (modalEl && !modalEl.hidden) renderModalBody();
    state.listeners.forEach((fn) => {
      try { fn(getPublicState()); } catch (_) {}
    });
  }

  function getPublicState() {
    return {
      ready: state.ready,
      user: state.user,
      bookmarks: Object.values(state.bookmarks),
      bookmarkCount: Object.keys(state.bookmarks).length,
      projectId: (window.GOAR_FIREBASE_CONFIG || DEFAULT_FIREBASE_CONFIG).projectId
    };
  }

  async function initFirebaseSdk() {
    if (state.app) return true;
    try {
      const [appMod, authMod, fsMod] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-firestore.js`)
      ]);

      const cfg = Object.assign({}, DEFAULT_FIREBASE_CONFIG, window.GOAR_FIREBASE_CONFIG || {});
      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(cfg);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app, FIRESTORE_DB_ID);

      state.app = app;
      state.auth = auth;
      state.db = db;
      state.fb = { appMod, authMod, fsMod };
      state.ready = true;

      authMod.onAuthStateChanged(auth, async (user) => {
        state.user = user || null;
        if (state.unsubBookmarks) {
          state.unsubBookmarks();
          state.unsubBookmarks = null;
        }
        if (user) {
          await syncUserProfile(user);
          await mergeLocalBookmarksToCloud(user);
          subscribeCloudBookmarks(user);
        }
        emit();
      });

      emit();
      return true;
    } catch (err) {
      state.sdkError = err && err.message ? err.message : "Firebase SDK unavailable offline";
      emit();
      return false;
    }
  }

  async function syncUserProfile(user) {
    if (!state.db || !state.fb) return;
    const { doc, setDoc, serverTimestamp } = state.fb.fsMod;
    try {
      const payload = {
        displayName: String(user.displayName || (user.isAnonymous ? "Guest Explorer" : (user.email || "Goar User"))).slice(0, 120),
        email: (user.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) ? user.email.slice(0, 200) : "",
        photoURL: (user.photoURL && user.photoURL.startsWith("https://")) ? user.photoURL.slice(0, 500) : "",
        theme: document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark",
        updatedAt: serverTimestamp()
      };
      await setDoc(doc(state.db, "users", user.uid), payload, { merge: true });
    } catch (_) {
      // Non-fatal if Firestore rules aren't deployed yet
    }
  }

  async function mergeLocalBookmarksToCloud(user) {
    if (!state.db || !state.fb) return;
    const { doc, setDoc, serverTimestamp } = state.fb.fsMod;
    const localEntries = Object.entries(state.bookmarks);
    for (const [id, item] of localEntries) {
      if (!item || !VALID_KINDS.has(item.kind)) continue;
      try {
        await setDoc(doc(state.db, "users", user.uid, "bookmarks", id), {
          kind: item.kind,
          slug: String(item.slug || "").slice(0, 120),
          title: String(item.title || item.slug || "Saved Item").slice(0, 160),
          apiUrl: String(item.apiUrl || "").slice(0, 400),
          createdAt: serverTimestamp()
        }, { merge: false });
      } catch (_) {
        // Ignore if doc already exists (createdAt immutable) or offline
      }
    }
  }

  function subscribeCloudBookmarks(user) {
    if (!state.db || !state.fb) return;
    const { collection, onSnapshot } = state.fb.fsMod;
    try {
      const colRef = collection(state.db, "users", user.uid, "bookmarks");
      state.unsubBookmarks = onSnapshot(colRef, (snap) => {
        const merged = Object.assign({}, state.bookmarks);
        snap.docs.forEach((d) => {
          const data = d.data();
          if (data && VALID_KINDS.has(data.kind)) {
            merged[d.id] = {
              id: d.id,
              kind: data.kind,
              slug: data.slug,
              title: data.title,
              apiUrl: data.apiUrl || ""
            };
          }
        });
        state.bookmarks = merged;
        saveLocalBookmarks(state.bookmarks);
        emit();
      }, () => {});
    } catch (_) {}
  }

  async function toggleBookmark(item) {
    if (!item || !VALID_KINDS.has(item.kind) || !item.slug) return false;
    const id = makeBookmarkId(item.kind, item.slug);
    const exists = Boolean(state.bookmarks[id]);

    if (exists) {
      delete state.bookmarks[id];
      saveLocalBookmarks(state.bookmarks);
      emit();
      if (state.user && state.db && state.fb) {
        try {
          const { doc, deleteDoc } = state.fb.fsMod;
          await deleteDoc(doc(state.db, "users", state.user.uid, "bookmarks", id));
        } catch (_) {}
      }
      return false;
    } else {
      const record = {
        id,
        kind: item.kind,
        slug: String(item.slug).slice(0, 120),
        title: String(item.title || item.slug).slice(0, 160),
        apiUrl: String(item.apiUrl || "").slice(0, 400)
      };
      state.bookmarks[id] = record;
      saveLocalBookmarks(state.bookmarks);
      emit();
      if (state.user && state.db && state.fb) {
        try {
          const { doc, setDoc, serverTimestamp } = state.fb.fsMod;
          await setDoc(doc(state.db, "users", state.user.uid, "bookmarks", id), {
            kind: record.kind,
            slug: record.slug,
            title: record.title,
            apiUrl: record.apiUrl,
            createdAt: serverTimestamp()
          });
        } catch (_) {}
      }
      return true;
    }
  }

  function isBookmarked(kind, slug) {
    return Boolean(state.bookmarks[makeBookmarkId(kind, slug)]);
  }

  function formatAuthError(err) {
    const code = (err && err.code) || "";
    if (code === "auth/unauthorized-domain") {
      return "Add goarxyz.com in Firebase Console → Authentication → Settings → Authorized domains.";
    }
    if (code === "auth/operation-not-allowed") {
      return "Enable this sign-in provider in Firebase Console → Authentication → Sign-in method (project gen-lang-client-0394515538).";
    }
    if (code === "auth/popup-closed-by-user") {
      return "Sign-in popup was closed before completing.";
    }
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
      return "Invalid email or password. Try signing up or checking your credentials.";
    }
    if (code === "auth/email-already-in-use") {
      return "An account already exists for that email. Switch to Sign In instead.";
    }
    if (code === "auth/weak-password") {
      return "Password must be at least 6 characters.";
    }
    return (err && err.message) ? err.message : "Authentication failed. Bookmarks still save locally.";
  }

  async function signInWithGoogle() {
    await initFirebaseSdk();
    const { GoogleAuthProvider, signInWithPopup } = state.fb.authMod;
    const provider = new GoogleAuthProvider();
    return signInWithPopup(state.auth, provider);
  }

  async function signInWithEmail(email, password) {
    await initFirebaseSdk();
    const { signInWithEmailAndPassword } = state.fb.authMod;
    return signInWithEmailAndPassword(state.auth, email, password);
  }

  async function signUpWithEmail(email, password) {
    await initFirebaseSdk();
    const { createUserWithEmailAndPassword } = state.fb.authMod;
    return createUserWithEmailAndPassword(state.auth, email, password);
  }

  async function signInGuest() {
    await initFirebaseSdk();
    const { signInAnonymously } = state.fb.authMod;
    return signInAnonymously(state.auth);
  }

  async function signOutUser() {
    if (!state.auth || !state.fb) return;
    await state.fb.authMod.signOut(state.auth);
  }

  async function submitToCatalog({ kind, title, url, description }) {
    await initFirebaseSdk();
    if (!VALID_KINDS.has(kind)) throw new Error("Choose a valid resource type.");
    const cleanTitle = String(title || "").trim().slice(0, 120);
    const cleanUrl = String(url || "").trim().slice(0, 400);
    const cleanDesc = String(description || "").trim().slice(0, 600);
    if (cleanTitle.length < 2) throw new Error("Title must be at least 2 characters.");
    if (!/^https:\/\/[^\s/]+\.[^\s]+$/.test(cleanUrl)) {
      throw new Error("URL must be a valid https:// link.");
    }
    if (!state.user) {
      try {
        await signInGuest();
      } catch (e) {
        throw new Error("Sign in first to submit to Firestore (" + formatAuthError(e) + ")");
      }
    }
    const { collection, addDoc, serverTimestamp } = state.fb.fsMod;
    return addDoc(collection(state.db, "submissions"), {
      uid: state.user.uid,
      kind,
      title: cleanTitle,
      url: cleanUrl,
      description: cleanDesc,
      status: "pending",
      createdAt: serverTimestamp()
    });
  }

  /* ── UI: Top Navbar Account Pill + Monochrome Frosted Account Modal ── */
  let modalEl = null;
  let statusBanner = "";
  let statusTone = "info";

  function setStatus(msg, tone) {
    statusBanner = msg || "";
    statusTone = tone || "info";
    if (modalEl && !modalEl.hidden) renderModalBody();
  }

  function updateNavButtons() {
    const count = Object.keys(state.bookmarks).length;
    document.querySelectorAll("[data-firebase-auth-slot]").forEach((slot) => {
      const label = state.user
        ? (state.user.isAnonymous ? "Guest Cloud" : (state.user.displayName || state.user.email || "Account").split(" ")[0].slice(0, 14))
        : (count > 0 ? `Saved (${count})` : "Cloud Sync");
      const dotClass = state.user ? "fb-dot-online" : "fb-dot-local";
      slot.innerHTML = `
        <button type="button" class="fb-nav-pill ${state.user ? "is-signed-in" : ""}" data-action="open-firebase-modal" title="Firebase Auth & Cloud Bookmarks (${count} saved)">
          <span class="fb-dot ${dotClass}"></span>
          <span class="fb-nav-text-hide-xs">${esc(label)}</span>
          ${count > 0 ? `<span class="fb-nav-count">${count}</span>` : ""}
        </button>
      `;
    });
  }

  function refreshBookmarkButtons() {
    document.querySelectorAll("[data-bookmark-kind][data-bookmark-slug]").forEach((btn) => {
      const saved = isBookmarked(btn.dataset.bookmarkKind, btn.dataset.bookmarkSlug);
      btn.classList.toggle("is-bookmarked", saved);
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      btn.title = saved ? "Remove from Saved Library" : "Save to Firebase Cloud Library";
      const lbl = btn.querySelector("[data-bm-label]");
      if (lbl) lbl.textContent = saved ? "Saved" : "Save";
    });
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "goar-firebase-modal";
    modalEl.className = "skill-modal-backdrop";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-label", "Firebase Cloud Account & Saved Library");
    modalEl.innerHTML = `
      <div class="skill-modal fb-modal">
        <div class="skill-modal-head">
          <div>
            <h2 style="margin:0;font-size:19px;font-weight:700;letter-spacing:-0.02em;color:var(--on-bg)">Goar Cloud Sync · Firebase</h2>
            <div id="fb-modal-sub" style="margin-top:4px;font-family:var(--font-mono);font-size:11.5px;color:var(--on-surface-variant)">
              Project gen-lang-client-0394515538 · Auth &amp; Firestore Bookmarks
            </div>
          </div>
          <button type="button" class="site-icon-circle" id="fb-modal-close" aria-label="Close Cloud Sync">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
        <div class="fb-modal-tabs" role="tablist">
          <button type="button" class="fb-tab-btn" data-fb-tab="saved">Saved Library</button>
          <button type="button" class="fb-tab-btn" data-fb-tab="account">Sign In / Account</button>
          <button type="button" class="fb-tab-btn" data-fb-tab="submit">Submit to Hub</button>
        </div>
        <div id="fb-modal-body" class="fb-modal-body"></div>
        <div class="skill-modal-foot">
          <span id="fb-modal-foot-status" style="font-family:var(--font-mono);font-size:11.5px;color:var(--on-surface-variant)"></span>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn-secondary" id="fb-export-json" style="height:34px;padding:0 13px;font-size:12px">Export Saved JSON</button>
            <button type="button" class="btn-secondary" id="fb-signout-btn" style="height:34px;padding:0 13px;font-size:12px;display:none">Sign Out</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) closeModal();
      const tabBtn = e.target.closest("[data-fb-tab]");
      if (tabBtn) {
        state.modalTab = tabBtn.dataset.fbTab;
        statusBanner = "";
        renderModalBody();
      }
      const rmBtn = e.target.closest("[data-fb-remove]");
      if (rmBtn) {
        const [k, ...rest] = rmBtn.dataset.fbRemove.split(":");
        toggleBookmark({ kind: k, slug: rest.join(":") });
      }
      const cpBtn = e.target.closest("[data-fb-copy-url]");
      if (cpBtn) {
        const u = cpBtn.dataset.fbCopyUrl;
        if (navigator.clipboard) navigator.clipboard.writeText(u).catch(() => {});
        cpBtn.textContent = "Copied";
        setTimeout(() => { cpBtn.textContent = "API URL"; }, 1200);
      }
    });

    modalEl.querySelector("#fb-modal-close").addEventListener("click", closeModal);
    modalEl.querySelector("#fb-signout-btn").addEventListener("click", async () => {
      await signOutUser();
      setStatus("Signed out. Your bookmarks remain cached locally on this browser.", "info");
    });
    modalEl.querySelector("#fb-export-json").addEventListener("click", () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        project: "goar-aa17f",
        bookmarks: Object.values(state.bookmarks)
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "goar-studio-saved-hub.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    return modalEl;
  }

  function renderModalBody() {
    if (!modalEl) return;
    modalEl.querySelectorAll("[data-fb-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.fbTab === state.modalTab);
    });

    const signOutBtn = modalEl.querySelector("#fb-signout-btn");
    if (signOutBtn) signOutBtn.style.display = state.user ? "inline-flex" : "none";

    const footStatus = modalEl.querySelector("#fb-modal-foot-status");
    if (footStatus) {
      footStatus.textContent = state.user
        ? `Cloud Firestore Active · UID ${state.user.uid.slice(0, 10)}…`
        : "Local Browser Cache · Sign in to sync across devices";
    }

    const body = modalEl.querySelector("#fb-modal-body");
    const bannerHtml = statusBanner
      ? `<div class="fb-banner fb-banner-${esc(statusTone)}">${esc(statusBanner)}</div>`
      : "";

    if (state.modalTab === "saved") {
      const items = Object.values(state.bookmarks);
      if (!items.length) {
        body.innerHTML = `${bannerHtml}
          <div class="fb-empty">
            <strong>No saved items yet</strong>
            <p>Click <strong>Save</strong> on any DESIGN.md system, SKILL.md playbook, API, or MCP server to build your personal synced Goar toolkit.</p>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px">
              <a href="design.html" class="skill-mini-btn">Explore 806 DESIGN.md</a>
              <a href="skills.html" class="skill-mini-btn">Explore 210 Skills</a>
              <a href="apis.html" class="skill-mini-btn">Explore 186 APIs &amp; MCPs</a>
            </div>
          </div>`;
        return;
      }

      const kindLabels = { design: "DESIGN.md", skill: "SKILL.md", api: "API", mcp: "MCP" };
      body.innerHTML = `${bannerHtml}
        <div class="fb-saved-list">
          ${items.map((it) => `
            <div class="fb-saved-row">
              <div style="min-width:0">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:2px">
                  <span class="fb-kind-pill">${esc(kindLabels[it.kind] || it.kind)}</span>
                  <strong style="font-size:14px;color:var(--on-bg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.title)}</strong>
                </div>
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--on-surface-variant);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                  ${esc(it.apiUrl || it.slug)}
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-shrink:0">
                ${it.apiUrl ? `<button type="button" class="skill-mini-btn" data-fb-copy-url="${esc(it.apiUrl)}">API URL</button>` : ""}
                <button type="button" class="skill-mini-btn" data-fb-remove="${esc(it.kind)}:${esc(it.slug)}">Remove</button>
              </div>
            </div>
          `).join("")}
        </div>`;
      return;
    }

    if (state.modalTab === "account") {
      if (state.user) {
        body.innerHTML = `${bannerHtml}
          <div class="fb-profile-card">
            <div class="fb-avatar">${esc((state.user.displayName || state.user.email || "G").slice(0, 1).toUpperCase())}</div>
            <div>
              <div style="font-size:16px;font-weight:700;color:var(--on-bg)">${esc(state.user.displayName || (state.user.isAnonymous ? "Guest Cloud Session" : state.user.email))}</div>
              <div style="font-family:var(--font-mono);font-size:12px;color:var(--on-surface-variant)">${esc(state.user.email || "Anonymous Firebase Session")} · UID ${esc(state.user.uid)}</div>
              <div style="margin-top:8px;font-size:13px;color:var(--on-surface-variant)">
                All saved DESIGN.md specs, Skills, APIs, and MCPs automatically sync with Cloud Firestore under <code>users/${esc(state.user.uid.slice(0, 8))}…/bookmarks</code>.
              </div>
            </div>
          </div>`;
        return;
      }

      body.innerHTML = `${bannerHtml}
        <div class="fb-auth-stack">
          <div style="font-size:13.5px;color:var(--on-surface-variant);line-height:1.55">
            Sign in with Firebase Auth (project <code>goar-aa17f</code>) to sync your saved DESIGN.md systems, Skills, APIs, and MCP servers across devices, or submit community resources.
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <button type="button" class="btn-primary" id="fb-google-btn" style="justify-content:center;height:42px">Continue with Google</button>
            <button type="button" class="btn-secondary" id="fb-guest-btn" style="justify-content:center;height:42px">Instant Guest Cloud</button>
          </div>
          <div class="fb-divider"><span>or use email &amp; password</span></div>
          <form id="fb-email-form" class="fb-form">
            <input type="email" id="fb-email" class="fb-input" placeholder="you@domain.com" required autocomplete="email" />
            <input type="password" id="fb-pass" class="fb-input" placeholder="Password (min 6 chars)" required minlength="6" autocomplete="current-password" />
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="submit" class="btn-primary" data-mode="signin" style="height:38px;padding:0 18px;font-size:13px">Sign In</button>
              <button type="button" class="btn-secondary" id="fb-signup-btn" style="height:38px;padding:0 18px;font-size:13px">Create Account</button>
            </div>
          </form>
        </div>`;

      body.querySelector("#fb-google-btn").addEventListener("click", async () => {
        try {
          await signInWithGoogle();
          setStatus("Signed in with Google! Cloud Firestore bookmarks synced.", "success");
        } catch (err) {
          setStatus(formatAuthError(err), "error");
        }
      });
      body.querySelector("#fb-guest-btn").addEventListener("click", async () => {
        try {
          await signInGuest();
          setStatus("Connected via Firebase Guest Session! Bookmarks synced to Firestore.", "success");
        } catch (err) {
          setStatus(formatAuthError(err), "error");
        }
      });
      body.querySelector("#fb-email-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const email = body.querySelector("#fb-email").value.trim();
        const pass = body.querySelector("#fb-pass").value;
        try {
          await signInWithEmail(email, pass);
          setStatus("Signed in! Your saved library is synced with Firestore.", "success");
        } catch (err) {
          setStatus(formatAuthError(err), "error");
        }
      });
      body.querySelector("#fb-signup-btn").addEventListener("click", async () => {
        const email = body.querySelector("#fb-email").value.trim();
        const pass = body.querySelector("#fb-pass").value;
        if (!email || pass.length < 6) {
          setStatus("Enter a valid email and a password of at least 6 characters.", "error");
          return;
        }
        try {
          await signUpWithEmail(email, pass);
          setStatus("Account created! Cloud Firestore sync is now active.", "success");
        } catch (err) {
          setStatus(formatAuthError(err), "error");
        }
      });
      return;
    }

    if (state.modalTab === "submit") {
      body.innerHTML = `${bannerHtml}
        <form id="fb-submit-form" class="fb-form">
          <div style="font-size:13.5px;color:var(--on-surface-variant);line-height:1.55">
            Propose a new <code>SKILL.md</code>, <code>DESIGN.md</code>, REST API, or official MCP server to the Goar Hub catalog. Validated strictly by Cloud Firestore Security Rules.
          </div>
          <div style="display:grid;grid-template-columns:150px 1fr;gap:10px">
            <select id="fb-sub-kind" class="skills-select" required>
              <option value="api">REST API</option>
              <option value="mcp">MCP Server</option>
              <option value="skill">SKILL.md</option>
              <option value="design">DESIGN.md</option>
            </select>
            <input type="text" id="fb-sub-title" class="fb-input" placeholder="Resource title (e.g. Stripe Billing MCP)" required minlength="2" maxlength="120" />
          </div>
          <input type="url" id="fb-sub-url" class="fb-input" placeholder="https://... (spec, repo, or endpoint URL)" required maxlength="400" />
          <textarea id="fb-sub-desc" class="fb-input" rows="3" placeholder="Short description of what this resource unlocks…" maxlength="600" style="height:auto;padding:10px 12px;resize:vertical"></textarea>
          <button type="submit" class="btn-primary" style="height:40px;align-self:flex-start;padding:0 20px;font-size:13px">Submit to Firestore Queue</button>
        </form>`;

      body.querySelector("#fb-submit-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        try {
          await submitToCatalog({
            kind: body.querySelector("#fb-sub-kind").value,
            title: body.querySelector("#fb-sub-title").value,
            url: body.querySelector("#fb-sub-url").value,
            description: body.querySelector("#fb-sub-desc").value
          });
          body.querySelector("#fb-submit-form").reset();
          setStatus("Submitted cleanly to Cloud Firestore (`submissions` queue) with status: pending!", "success");
        } catch (err) {
          setStatus(err && err.message ? err.message : "Submission failed.", "error");
        }
      });
    }
  }

  function openModal(tab) {
    ensureModal();
    state.modalTab = tab || (Object.keys(state.bookmarks).length ? "saved" : "account");
    statusBanner = "";
    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
    renderModalBody();
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    document.body.style.overflow = "";
  }

  document.addEventListener("click", (e) => {
    const openBtn = e.target.closest('[data-action="open-firebase-modal"]');
    if (openBtn) {
      openModal(openBtn.dataset.fbOpenTab || undefined);
      return;
    }
    const bmBtn = e.target.closest("[data-bookmark-kind][data-bookmark-slug]");
    if (bmBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleBookmark({
        kind: bmBtn.dataset.bookmarkKind,
        slug: bmBtn.dataset.bookmarkSlug,
        title: bmBtn.dataset.bookmarkTitle || bmBtn.dataset.bookmarkSlug,
        apiUrl: bmBtn.dataset.bookmarkUrl || ""
      });
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && !modalEl.hidden) closeModal();
  });

  window.goarFirebase = {
    init: initFirebaseSdk,
    openModal,
    closeModal,
    toggleBookmark,
    isBookmarked,
    getState: getPublicState,
    subscribe(fn) {
      state.listeners.add(fn);
      return () => state.listeners.delete(fn);
    },
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signInGuest,
    signOut: signOutUser,
    submitToCatalog,
    refreshButtons: refreshBookmarkButtons
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      updateNavButtons();
      refreshBookmarkButtons();
      initFirebaseSdk();
    });
  } else {
    updateNavButtons();
    refreshBookmarkButtons();
    initFirebaseSdk();
  }
})();
