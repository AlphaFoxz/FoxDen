# MVP v4 API 验收待办

## P0 必须处理

1. 修复 `docker/docker-compose.yml` 的 build context。
   - 当前缺失：`foxden-admin`、`foxden-gateway`、`foxden-user`、`foxden-fund`、`foxden-game`、`foxden-web`。
   - 建议：要么改为当前仓库真实模块路径和 Dockerfile，要么裁剪为 MVP 需要的服务。

2. 修复 PostgreSQL 初始化脚本挂载。
   - 当前宿主机存在 `docker/postgres/init/001_foxden_platform_mvp.sql`，但容器内 `/docker-entrypoint-initdb.d` 为空。
   - 建议：验证 Docker Desktop 对 E 盘共享/挂载权限，或把初始化文件移到 Docker 可见路径，再重新创建干净数据目录。

3. 提供可运行后端。
   - 当前 `127.0.0.1:12003` 和 `127.0.0.1:8081` 不可连接。
   - `.\gradlew.bat --version` 120 秒超时，Gradle 8.14.4 分发包未下载完成。
   - 建议：提供内网镜像、预装 Gradle 8.14.4，或提交可直接运行的后端镜像。

4. 重新验证 `/auth/tenant/resolve`。
   - 必测：`tenantCode=demo` 200。
   - 必测：不存在租户 404。
   - 必测：停用租户 403。
   - 必测：过期租户 410。
   - 必测：完整域名命中和 `{code}.${SAAS_BASE_DOMAIN}` 回退命中。

5. 补齐停用和过期租户测试数据。
   - 当前 SQL 种子只看到正常 `demo` 租户。
   - 建议增加 `demo_disabled`、`demo_expired` 或提供 API 创建步骤。

## P1 建议处理

1. 明确 H5 代理目标。
   - 当前 `foxden-h5/vite.config.ts` 代理 `/dev-api` 到 `http://127.0.0.1:12003`。
   - 若后端实际端口不是 12003，需要同步 `.env` 或 Vite 配置。

2. 明确 `/auth/tenant/resolve` 响应契约。
   - 当前前端兼容 `data.tenantId`、`data.tenantCode`、`data.companyName`、`data.tenantName`。
   - 建议固定字段和错误码，避免前后端各自兼容导致回归难测。

3. 提供后端 API 自动化运行方式。
   - 建议交付 curl/Postman/Playwright API 测试入口，至少覆盖本轮 P0 用例。

## 最终复测后待办（2026-08-15）

1. 修复或明确接受未授权管理列表访问。
   - 当前不带 token 请求 `/system/tenant/list`、`/system/tenant/package/list`、`/system/user/list` 也返回数据。
   - 建议后端检查 Sa-Token 注解拦截、AOP/注解处理依赖和全局安全配置。

2. 补充 Compose 全量 build 证据。
   - 当前 API 测试员本机执行 `docker compose build admin-web h5-web` 和 `docker compose build admin` 均 180 秒超时。
   - 建议提供完整 CI 日志、预构建镜像，或优化 Dockerfile 依赖缓存。

3. 明确 `/auth/tenant/resolve` 错误码语义。
   - 当前 HTTP 传输状态均为 200，业务状态在 JSON `code` 中区分 404/403/410。
   - 若验收要求真实 HTTP 状态码，需要后端调整响应策略。

## 最终最终复测后待办（2026-08-15）

无阻塞 TODO。

非阻塞建议：
- 继续保留 `/auth/tenant/resolve` 的错误码契约说明：当前采用 HTTP 200 + JSON `code=404/403/410`。
- 若后续进入对外环境，建议补充自动化回归脚本覆盖匿名 401、登录后 200、租户解析和 H5 代理链路。
