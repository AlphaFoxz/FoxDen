# MVP v4 Compose Build Evidence

## 结论

Compose build 证据返工完成。`admin`、`admin-web`、`h5-web` 均可构建；180 秒超时是冷构建耗时不足，不是镜像构建失败。

## Config

命令：

```powershell
docker compose -f .\docker\docker-compose.yml config
```

结果：通过。

默认服务范围：`postgres`、`redis`、`minio`、`admin`、`admin-web`、`h5-web`。

未重新引入：`gateway`、`user`、`fund`、`game`、`rabbitmq`。

数据库范围：只初始化 `foxden_platform`，不创建 `foxden_business`。

## 分服务 Build

命令：

```powershell
docker compose -f .\docker\docker-compose.yml build --no-cache --progress plain admin-web
docker compose -f .\docker\docker-compose.yml build --no-cache --progress plain h5-web
docker compose -f .\docker\docker-compose.yml build --no-cache --progress plain admin
```

结果：

- `admin-web`: 成功，约 259 秒。`npm install --legacy-peer-deps` 约 205 秒，`vite build --mode production` 成功。
- `h5-web`: 成功，约 38 秒。`npm ci` 成功，`vue-tsc --noEmit && vite build` 成功。
- `admin`: 成功，约 453 秒。Gradle `:foxden-app:foxden-app-admin:bootJar` 成功，输出 `BUILD SUCCESSFUL in 6m 59s`。

## Full Compose

默认 `12003` 在当前机器被 Java live service 占用：

```text
TCP 0.0.0.0:12003 LISTENING 26340
ProcessName=java
```

为不影响 live service，使用临时宿主机端口复验：

```powershell
$env:POSTGRES_PUBLISHED_PORT='15433'
$env:REDIS_PUBLISHED_PORT='16380'
$env:MINIO_API_PUBLISHED_PORT='19000'
$env:MINIO_CONSOLE_PUBLISHED_PORT='19001'
$env:ADMIN_PUBLISHED_PORT='13003'
$env:ADMIN_WEB_PUBLISHED_PORT='13000'
$env:H5_WEB_PUBLISHED_PORT='13001'
docker compose -p foxden_mvp_stack -f .\docker\docker-compose.yml up -d --build --wait
```

结果：

- `postgres`: `15433->5432`，healthy。
- `redis`: `16380->6379`，healthy。
- `minio`: `19000->9000`，`19001->9001`。
- `admin`: `13003->12003`，HTTP 200。
- `admin-web`: `13000->80`，HTTP 200。
- `h5-web`: `13001->80`，HTTP 200。

后端启动日志包含：

```text
Tomcat started on port 12003
Started FoxdenAdminApplicationKt
FoxDen Admin启动成功
```

DB 种子验证：

```text
sys_tenant: 000000 / FoxDen 平台, demo / 演示站点
sys_user: admin, demo_admin
```

## 下一步建议

- CI/CD 对 `admin-web` 和 `admin` build timeout 放宽到 10-15 分钟，或配置依赖缓存。
- 默认端口启动前确认 `12003` 未被本机 Java 服务占用；否则使用 `ADMIN_PUBLISHED_PORT` 覆盖。
