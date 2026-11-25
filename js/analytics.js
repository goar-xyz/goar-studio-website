/* ============================================================================
 * GOAR STUDIO — FIRST-PARTY GTM, GA4, CLOUDFLARE RUM & EDGE ANALYTICS
 * Subdomain: https://metrics.goarxyz.com (Cloudflare Edge Worker + KV)
 *
 * Automatically wires:
 *   1. Standard Google Tag Manager (`window.dataLayer`) loaded first-party via
 *      https://metrics.goarxyz.com/gtm.js?id=GTM-XXXXXXX
 *   2. Google Analytics 4 (`gtag`) routed first-party via
 *      https://metrics.goarxyz.com/gtag/js + transport_url: metrics.goarxyz.com
 *   3. Cloudflare Web Analytics (RUM) beacon (auto-injected + token synced)
 *   4. Core Web Vitals (LCP, CLS, INP, TTFB) + product interaction telemetry
 *      to https://metrics.goarxyz.com/collect (live dashboard at /stats)
 * ============================================================================ */

(function () {
  const METRICS_ORIGIN = "https://metrics.goarxyz.com";
  const DEFAULT_CF_TOKEN = "f17ba046de5441f68cc3bdeb44d5e652";
  const DEFAULT_GA4_ID = "G-0LSX2P657V";

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  const cwv = { lcp: null, cls: 0, inp: null, ttfb: null };
  let cwvFlushed = false;

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") || "dark";
  }

  function sendEdgeBeacon(eventName, details) {
    const payload = Object.assign({
      event: eventName,
      path: location.pathname || "/",
      theme: currentTheme(),
      ts: Date.now()
    }, details || {});

    // 1. Push structured event to Google Tag Manager / GA4 dataLayer
    window.dataLayer.push(Object.assign({ event: eventName }, details || {}));
    if (window._goarGa4Active) {
      gtag("event", eventName, details || {});
    }

    // 2. Dispatch non-blocking beacon to first-party Cloudflare Edge Collector
    try {
      const body = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(`${METRICS_ORIGIN}/collect`, new Blob([body], { type: "application/json" }));
      } else {
        fetch(`${METRICS_ORIGIN}/collect`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true
        }).catch(() => {});
      }
    } catch (_) {}
  }

  function bootFirstPartyTags(cfg) {
    const conf = Object.assign({
      gtmId: "",
      ga4Id: DEFAULT_GA4_ID,
      cfBeaconToken: DEFAULT_CF_TOKEN,
      firstPartyHost: METRICS_ORIGIN
    }, cfg || {}, window.GOAR_METRICS_CONFIG || {});

    const host = conf.firstPartyHost || METRICS_ORIGIN;

    // 1. First-Party Google Tag Manager Container (if configured in KV or window.GOAR_METRICS_CONFIG)
    if (conf.gtmId && /^GTM-[A-Z0-9]+$/i.test(conf.gtmId) && !document.querySelector("script[data-goar-gtm]")) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const s = document.createElement("script");
      s.async = true;
      s.dataset.goarGtm = conf.gtmId;
      s.src = `${host}/gtm.js?id=${encodeURIComponent(conf.gtmId)}`;
      document.head.appendChild(s);
    }

    // 2. First-Party Google Analytics 4 (if configured)
    if (conf.ga4Id && /^G-[A-Z0-9]+$/i.test(conf.ga4Id) && !document.querySelector("script[data-goar-ga4]")) {
      window._goarGa4Active = true;
      gtag("js", new Date());
      gtag("config", conf.ga4Id, {
        transport_url: host,
        first_party_collection: true,
        anonymize_ip: true,
        send_page_view: true
      });
      const s = document.createElement("script");
      s.async = true;
      s.dataset.goarGa4 = conf.ga4Id;
      s.src = `${host}/gtag/js?id=${encodeURIComponent(conf.ga4Id)}`;
      document.head.appendChild(s);
    }

    // 3. Cloudflare Web Analytics RUM Beacon (if not already auto-injected by Cloudflare edge)
    if (conf.cfBeaconToken && !document.querySelector('script[src*="cloudflareinsights.com/beacon"]')) {
      const b = document.createElement("script");
      b.defer = true;
      b.src = "https://static.cloudflareinsights.com/beacon.min.js";
      b.setAttribute("data-cf-beacon", JSON.stringify({ token: conf.cfBeaconToken }));
      document.head.appendChild(b);
    }
  }

  // Observe Core Web Vitals (LCP, CLS, INP, TTFB)
  function initCoreWebVitals() {
    try {
      const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
      if (nav && nav.responseStart > 0) {
        cwv.ttfb = Math.round(nav.responseStart);
      }
      if ("PerformanceObserver" in window) {
        try {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1];
            if (last) cwv.lcp = Math.round(last.startTime);
          }).observe({ type: "largest-contentful-paint", buffered: true });
        } catch (_) {}

        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) cwv.cls += entry.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
        } catch (_) {}

        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.duration && (cwv.inp === null || entry.duration > cwv.inp)) {
                cwv.inp = Math.round(entry.duration);
              }
            }
          }).observe({ type: "event", buffered: true, durationThreshold: 40 });
        } catch (_) {}
      }
    } catch (_) {}

    const flushCwv = () => {
      if (cwvFlushed) return;
      cwvFlushed = true;
      if (cwv.lcp !== null || cwv.ttfb !== null) {
        sendEdgeBeacon("core_web_vitals", {
          cwv: {
            lcp: cwv.lcp,
            cls: Number(cwv.cls.toFixed(4)),
            inp: cwv.inp,
            ttfb: cwv.ttfb
          }
        });
      }
    };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushCwv();
    });
    window.addEventListener("pagehide", flushCwv);
  }

  // Delegated product interaction telemetry across Design.md, Skills, APIs, Simulator & Firebase
  document.addEventListener("click", (e) => {
    const el = e.target.closest(
      "[data-design-open],[data-design-copy-md],[data-skill-view],[data-skill-copy],[data-inspect-api],[data-inspect-mcp],[data-bookmark-kind],[data-action],[data-tour],#hub-run-live,#api-tester-send"
    );
    if (!el) return;

    if (el.dataset.designOpen) return sendEdgeBeacon("design_inspect", { slug: el.dataset.designOpen });
    if (el.dataset.designCopyMd) return sendEdgeBeacon("design_copy", { slug: el.dataset.designCopyMd });
    if (el.dataset.skillView) return sendEdgeBeacon("skill_inspect", { slug: el.dataset.skillView });
    if (el.dataset.skillCopy) return sendEdgeBeacon("skill_copy", { slug: el.dataset.skillCopy });
    if (el.dataset.inspectApi) return sendEdgeBeacon("api_inspect", { slug: el.dataset.inspectApi });
    if (el.dataset.inspectMcp) return sendEdgeBeacon("mcp_inspect", { slug: el.dataset.inspectMcp });
    if (el.id === "hub-run-live" || el.id === "api-tester-send") return sendEdgeBeacon("api_live_test", { label: el.id });
    if (el.dataset.bookmarkKind) return sendEdgeBeacon("firebase_bookmark", { label: `${el.dataset.bookmarkKind}:${el.dataset.bookmarkSlug}` });
    if (el.dataset.tour) return sendEdgeBeacon("simulator_tour", { label: el.dataset.tour });
    if (el.dataset.action === "toggle-media-drawer") return sendEdgeBeacon("simulator_media_drawer", { label: "toggle" });
    if (el.dataset.action === "quick-connect-go") return sendEdgeBeacon("simulator_quick_connect", { label: "connect" });
    if (el.dataset.action === "open-firebase-modal") return sendEdgeBeacon("firebase_modal_open", { label: "nav" });
    if (el.dataset.action === "toggle-site-theme") return sendEdgeBeacon("theme_toggle", { label: currentTheme() });
  }, { passive: true });

  // Load runtime GTM/GA4 config from first-party metrics.goarxyz.com/config.js
  function loadRuntimeConfigAndBoot() {
    const cfgScript = document.createElement("script");
    cfgScript.async = true;
    cfgScript.src = `${METRICS_ORIGIN}/config.js`;
    cfgScript.onload = () => bootFirstPartyTags(window.GOAR_METRICS_CONFIG);
    cfgScript.onerror = () => bootFirstPartyTags({});
    document.head.appendChild(cfgScript);

    sendEdgeBeacon("page_view", {
      label: document.title.slice(0, 80),
      referrer: document.referrer ? new URL(document.referrer).hostname : "direct"
    });
    initCoreWebVitals();
  }

  window.goarAnalytics = {
    track: sendEdgeBeacon,
    metricsHost: METRICS_ORIGIN,
    statsUrl: `${METRICS_ORIGIN}/stats`,
    configureTags(cfg) {
      window.GOAR_METRICS_CONFIG = Object.assign(window.GOAR_METRICS_CONFIG || {}, cfg);
      bootFirstPartyTags(window.GOAR_METRICS_CONFIG);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadRuntimeConfigAndBoot);
  } else {
    loadRuntimeConfigAndBoot();
  }
})();
