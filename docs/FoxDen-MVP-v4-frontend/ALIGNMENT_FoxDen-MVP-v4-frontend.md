# FoxDen MVP v4 frontend alignment

## Original requirement

Frontend task package from project manager:

- Reuse `vue/` as the admin console; do not rewrite it.
- Add `foxden-h5/` as an independent tenant-side frontend using Vue 3, Vite, TypeScript, Pinia, and Element Plus.
- Tenant route: `/tenant/{code}/login`.
- First tenant version only resolves and displays tenant identity. It must not implement successful login or tenant dashboard navigation.
- Login button must be clickable and must clearly tell users that tenant login is not enabled. Add a Beta marker.
- Page load reads path code and `window.location.host`, then calls `GET /auth/tenant/resolve?tenantCode=xxx&host=xxx`.
- Review admin entries for tenant, package, and user; apply only minimal fixes if required.

## Existing project understanding

- Root project is a Kotlin/Spring multi-module backend with SQL schema files and a separate `vue/` frontend.
- `vue/` is already a Vue 3 + Vite + TypeScript + Element Plus admin console.
- Existing admin views and API modules include:
  - `vue/src/views/system/tenant/index.vue`
  - `vue/src/views/system/tenantPackage/index.vue`
  - `vue/src/views/system/user/index.vue`
  - `vue/src/api/system/tenant/index.ts`
  - `vue/src/api/system/tenantPackage/index.ts`
  - `vue/src/api/system/user/index.ts`
- Existing login page has tenant selection behavior, but it belongs to admin console and is not the independent tenant H5 login page.

## Scope boundary

In scope:

- Create independent `foxden-h5/` frontend project.
- Implement `/tenant/:code/login`.
- Resolve tenant by `tenantCode` and `host`.
- Show success, loading, and friendly failure states.
- Keep the login button as disabled-business-flow with a clear message.
- Document admin console entry review.

Out of scope:

- Member registration.
- Real tenant login success.
- Tenant dashboard.
- Betting, recharge, withdrawal, or game flows.
- Backend API implementation.
- Database schema changes.

## Clarifications and decisions

- The exact backend response shape is not finalized in this task package. Frontend will tolerate common RuoYi-style `{ code, msg, data }` and direct object responses.
- Tenant status and expiration will be interpreted from returned fields if present; HTTP/status/business errors will be mapped to friendly copy.
- Default development API prefix is `/dev-api`, proxied to `http://127.0.0.1:12003`, matching the existing admin development pattern.

## Open questions

- Final tenant resolve response contract should be confirmed by backend/API test roles when available.
- Production deployment path/domain strategy for `foxden-h5/` is not part of this frontend task and should be coordinated by project manager and DevOps.
