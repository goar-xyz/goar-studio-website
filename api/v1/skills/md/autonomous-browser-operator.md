---
name: autonomous-browser-operator
short-description: "Headless and interactive in-app browser DOM automation, multi-step web workflows, form execution, and structured scraping."
category: intelligence_and_browser
modes: build, ask, interactive
bots: atlas, goar
tools: substrate_phantom_worker, web_search, fetch_webpage, discover_tools
triggers: browser, navigate, scrape, extract, dom, click, form, login, automate, crawl, webpage, url, phantom, headless
user-invocable: true
---
# Autonomous Browser & Headless DOM Operator

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Ask`, `Interactive`
- **Aligned Specialists**: `@atlas`, `@goar`
- **Primary Tools**: `substrate_phantom_worker`, `fetch_webpage`, `web_search`, `discover_tools`

## Browser Automation Workflow
1. **DOM Inspection & Navigation**:
   - Navigate target URLs in the in-app browser or headless `PhantomDisplayCluster` (`substrate_phantom_worker`), inspect interactive selectors, and wait for network/DOM readiness.
2. **Multi-Step Interaction**:
   - Execute deterministic click, input, scroll, and JavaScript evaluation steps (`eval_js`) while preserving first-party session cookies and handling pagination.
3. **Structured Data Extraction**:
   - Extract clean JSON/CSV tables from live DOM trees and verify completeness before returning results.