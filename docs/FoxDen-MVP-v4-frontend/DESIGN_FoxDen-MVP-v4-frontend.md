# FoxDen MVP v4 frontend design

## Architecture

```mermaid
flowchart LR
  Browser["Browser /tenant/:code/login"] --> Router["Vue Router"]
  Router --> Page["TenantLogin.vue"]
  Page --> Store["Pinia tenant store"]
  Store --> Api["tenant API client"]
  Api --> Backend["GET /auth/tenant/resolve"]
  Page --> ElementPlus["Element Plus UI"]
```

## Layering

- `src/router`: owns route definitions and direct URL support.
- `src/views`: owns page-level UI and user interactions.
- `src/stores`: owns resolve state, loading, success, and error transitions.
- `src/api`: owns HTTP client and backend response normalization.
- `src/types`: owns tenant resolve contracts and status enums.
- `src/styles`: owns global responsive layout and visual polish.

## Module dependencies

```mermaid
flowchart TD
  main["main.ts"] --> router["router/index.ts"]
  main --> pinia["Pinia"]
  main --> styles["styles/base.css"]
  router --> login["views/TenantLogin.vue"]
  login --> store["stores/tenant.ts"]
  store --> api["api/tenant.ts"]
  api --> types["types/tenant.ts"]
```

## Interface contract

Request:

```http
GET /auth/tenant/resolve?tenantCode={code}&host={host}
```

Expected successful payload is tolerant to either:

```json
{
  "code": 200,
  "msg": "ok",
  "data": {
    "tenantCode": "demo",
    "tenantId": "000001",
    "tenantName": "Demo Tenant",
    "companyName": "Demo Tenant",
    "status": "0",
    "expireTime": "2026-12-31T23:59:59"
  }
}
```

or a direct tenant object.

## Data flow

```mermaid
sequenceDiagram
  participant U as User
  participant P as TenantLogin.vue
  participant S as Pinia store
  participant A as API client
  participant B as Backend
  U->>P: Open /tenant/acme/login
  P->>S: resolve(acme, window.location.host)
  S->>A: GET /auth/tenant/resolve
  A->>B: tenantCode + host
  B-->>A: tenant payload or error
  A-->>S: normalized result
  S-->>P: success/error state
  P-->>U: tenant card, form, or friendly error
```

## Error strategy

- Missing path code: show path error before backend call.
- HTTP 404 or backend not-found code: show "租户不存在".
- Disabled status or disabled code: show "租户已停用".
- Expired status/code or expired `expireTime`: show "租户已过期".
- Network or unknown errors: show a generic friendly resolve failure and keep route/host visible for support.

## Non-goals

- Authentication token handling.
- User session persistence.
- Tenant dashboard routing.
- Admin console rewrite.
