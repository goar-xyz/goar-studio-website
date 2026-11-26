---
name: nextjs-app-router-rsc
description: Structure Next.js Server Components, Client boundaries, streaming Suspense, Server Actions, and revalidation cleanly.
license: MIT
---
# Next.js App Router & RSC

## Objective
Maximize speed and maintainability in Next.js App Router apps by keeping data fetching on the server and client bundles minimal.

## Playbook
1. **Server-First Component Tree**:
   - Default all layouts and pages to React Server Components; push `'use client'` leaves down to interactive islands only.
   - Fetch independent data sources in parallel with `Promise.all` and wrap slow panels in `<Suspense>` boundaries with matched skeletons.
2. **Mutations & Security**:
   - Validate every Server Action payload with Zod and re-verify authentication and authorization inside the action itself (never trust client props).
   - Call `revalidatePath` or `revalidateTag` immediately after mutations so UI stays consistent.
3. **Metadata & Routing**:
   - Export typed `generateMetadata`, `loading.tsx`, `error.tsx`, and `not-found.tsx` for every major route segment.
