# FoxDen MVP v4 frontend tasks

## Dependency graph

```mermaid
flowchart TD
  T1["T1 review admin entries"] --> T6["T6 acceptance docs"]
  T2["T2 scaffold foxden-h5"] --> T3["T3 tenant resolve API"]
  T3 --> T4["T4 login page states"]
  T4 --> T5["T5 validation"]
  T5 --> T6
```

## T1 Review admin entries

- Input: existing `vue/` project.
- Output: evidence that tenant, package, and user views/API modules exist.
- Constraints: no admin rewrite; only minimal repairs if a required entry is absent.
- Acceptance: review result documented.

## T2 Scaffold foxden-h5

- Input: repository root and selected stack.
- Output: independent Vite project with Vue 3, TypeScript, Pinia, Element Plus.
- Constraints: keep project lightweight and independent from `vue/`.
- Acceptance: dependencies install and scripts are available.

## T3 Tenant resolve API

- Input: backend endpoint contract.
- Output: typed API client and normalization helpers.
- Constraints: tolerate RuoYi-style and direct object responses.
- Acceptance: request includes `tenantCode` and `host`; error mapping covers missing, disabled, expired, and unknown states.

## T4 Login page states

- Input: route `/tenant/:code/login`, store state, API result.
- Output: responsive page with loading, success, and failure states.
- Constraints: login button does not call real login.
- Acceptance: success view shows tenant info, current host/path, Beta marker, form, and disabled-login message.

## T5 Validation

- Input: implemented project.
- Output: type-check/build results and local visual verification.
- Constraints: no backend dependency for build; page can show friendly error if backend is unavailable.
- Acceptance: `npm run type-check` and `npm run build` pass.

## T6 Acceptance docs

- Input: implementation and validation results.
- Output: `ACCEPTANCE`, `FINAL`, and `TODO` documents.
- Constraints: report risks and missing backend/deployment confirmations.
- Acceptance: delivery report is complete and concise.
