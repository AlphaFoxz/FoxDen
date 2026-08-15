# FoxDen MVP v4 frontend TODO

## Needs project manager coordination

- Ask backend/API test roles to confirm the final `GET /auth/tenant/resolve` response contract, including success fields, disabled status code, expired status code, and not-found behavior.
- Ask backend role to fix or explain the current local HTTP 500 from `/auth/tenant/resolve?tenantCode=demo&host=127.0.0.1:12005`.
- Ask DevOps/project manager to confirm production deployment strategy for `foxden-h5/`, including domain, base path, API base URL, and fallback routing for direct `/tenant/:code/login` visits.

## Missing configuration

- Valid backend tenant fixture or seed data for `tenantCode=demo`.
- Production `VITE_API_BASE_URL` value if it should not be `/api`.

## Suggested next validation

- Run backend locally with a known active tenant.
- Open `http://127.0.0.1:12005/tenant/{code}/login`.
- Confirm the page shows tenant success information.
- Click login and confirm it only shows "租户登录功能未启用".
