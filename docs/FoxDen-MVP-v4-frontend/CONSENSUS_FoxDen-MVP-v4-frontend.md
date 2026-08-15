# FoxDen MVP v4 frontend consensus

## Requirement

Build a standalone tenant-side H5 login entry under `foxden-h5/`, while preserving `vue/` as the admin console. The page at `/tenant/:code/login` resolves tenant identity through `GET /auth/tenant/resolve` and presents tenant information plus a Beta-marked login form. Login is intentionally not enabled in MVP v4.

## Acceptance criteria

- `foxden-h5/` is an independent Vue 3 + Vite + TypeScript + Pinia + Element Plus project.
- `/tenant/:code/login` is routable directly in development and production builds.
- Page load sends `tenantCode` from the path and `host` from `window.location.host`.
- Successful resolve displays tenant name, tenant code/number, current host, current path, Beta marker, and login form.
- Failure states clearly distinguish tenant not found, disabled, expired, and generic resolve failures when possible.
- Login button is clickable and shows "租户登录功能未启用".
- No real tenant login, registration, dashboard, betting, recharge, withdrawal, or game flow is implemented.
- Admin console tenant, package, and user entries are reviewed; no broad rewrite is performed.
- `type-check` and `build` pass for `foxden-h5/`.

## Technical constraints

- Use Vue 3 Composition API with TypeScript.
- Use Pinia for tenant resolve state.
- Use Element Plus for form, button, alert, tag, and feedback controls.
- Use Vite proxy for local backend API forwarding.
- Do not store API keys or secrets in committed files.

## Confirmed assumptions

- `vue/` remains the admin project.
- The tenant H5 project is separate and can be run independently.
- Backend route `/auth/tenant/resolve` will be provided by backend.
- MVP login is a preview/recognition page only.

## Quality gates

- Requirement boundary is explicit.
- Design aligns with existing admin frontend stack.
- Acceptance criteria are testable.
- Critical assumptions and unresolved backend contract details are documented.
