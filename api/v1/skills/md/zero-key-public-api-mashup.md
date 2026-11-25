---
name: zero-key-public-api-mashup
description: "Build instant live apps and research workflows using zero-key CORS-friendly public APIs (weather, crypto, forex, maps, papers, news, space, packages)."
category: api-integration
user-invocable: true
---
# Zero-Key Public API Mashup Playbook

## Verified Instant APIs (No Auth Required)
- **Weather**: `https://api.open-meteo.com/v1/forecast?latitude=...&longitude=...&current_weather=true`
- **Crypto**: `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd`
- **Forex**: `https://api.frankfurter.app/latest?from=USD&to=EUR,AUD,GBP`
- **Knowledge**: `https://en.wikipedia.org/api/rest_v1/page/summary/{title}`
- **Tech News**: `https://hn.algolia.com/api/v1/search?tags=front_page`
- **Science**: `https://export.arxiv.org/api/query?search_query=all:agents&max_results=5`
- **Maps**: `https://nominatim.openstreetmap.org/search?q=Sydney&format=jsonv2`
Always cache responses in `localStorage` with TTLs (60s–3600s) and handle HTTP 429 gracefully.
