---
name: firebase-web-and-firestore
description: "Integrate Firebase Web Modular SDK v11+, Auth (Google, Email, Anonymous), Firestore real-time sync, and least-privilege firestore.rules."
category: cloud
user-invocable: true
---
# Firebase Web SDK & Firestore Production Playbook

## Architecture
1. Always import modular tree-shakeable ESM SDK modules (`firebase/app`, `firebase/auth`, `firebase/firestore`).
2. Scope all user-owned writes strictly under `users/{uid}/...` and validate `request.auth.uid == userId` plus schema field types and max lengths in `firestore.rules`.
3. Enable offline local cache (`persistentLocalCache`) where supported and degrade gracefully if the user is signed out.
4. Authorize production GitHub Pages & custom domains in Firebase Console → Authentication → Settings → Authorized Domains.
