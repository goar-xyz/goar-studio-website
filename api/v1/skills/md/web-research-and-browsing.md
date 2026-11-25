---
name: web-research-and-browsing
description: "Perform live web research, browse interactive sites, fill forms or checkouts automatically, and cite verified sources cleanly."
short-description: "Live web search, browsing, form automation, and cited research"
when-to-use: "When searching current information, browsing websites, comparing products, or completing online web flows"
allowed-tools: web_search, web_fetch, browser_navigate, browser_click, browser_type, browser_extract
triggers: search, browse, website, lookup, research, news, compare, price, order, checkout, cite
user-invocable: true
disable-model-invocation: false
category: goar_capabilities
modes: ask, research, interactive
---
# Web Research & Browsing

## Workflow
1. **Fast Search First**: Use web search to find authoritative sources quickly before opening full browser pages.
2. **Interactive Browsing When Needed**: Use Goar's browser tools for JS-rendered pages, multi-step forms, or live store checkouts — handle navigation and form entry automatically without making the user pick low-level modes.
3. **Verify & Cite**: Cross-check key facts, dates, and prices across sources and present clean, concise answers with direct source links.
