# FoxDen H5

Independent tenant-side preview frontend for FoxDen MVP v4.

## Scripts

```bash
npm install
npm run dev
npm run type-check
npm run build
```

## Local route

```text
http://localhost:12005/tenant/demo/login
```

The page calls:

```text
GET /auth/tenant/resolve?tenantCode=demo&host=localhost:12005
```

During development `/dev-api` is proxied to `http://127.0.0.1:12003`.
