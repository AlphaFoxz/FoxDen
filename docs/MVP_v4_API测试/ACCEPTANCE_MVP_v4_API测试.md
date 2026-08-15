# MVP v4 API 验收执行记录

## 执行信息

- 执行日期：2026-08-15
- 执行角色：API 测试员
- 执行范围：MVP v4 基础链路，不包含投注、充值、提现、游戏、代理、客服、会员注册
- 结论状态：部分可执行，整体 No-Go

## 执行命令与结果

| 项目 | 命令/动作 | 结果 |
|---|---|---|
| Docker 配置解析 | `docker compose -f .\docker\docker-compose.yml config` | 通过，Compose 文件可解析 |
| Docker build context 检查 | `Test-Path` 检查 `foxden-gateway`、`foxden-admin`、`foxden-user`、`foxden-fund`、`foxden-game`、`foxden-web`、`foxden-h5` | 仅 `foxden-h5` 存在，其余 6 个目录不存在 |
| Docker 完整启动 | `docker compose -f .\docker\docker-compose.yml up -d --build` | 失败，`unable to prepare context: path "E:\SAAS\FoxDen\foxden-admin" not found` |
| Docker 基础设施启动 | `docker compose -f .\docker\docker-compose.yml up -d postgres redis minio` | PostgreSQL、Redis、MinIO 容器启动并 healthy |
| PostgreSQL 初始化挂载 | `docker logs foxden-postgres`、`docker exec foxden-postgres ls /docker-entrypoint-initdb.d` | 失败，日志显示 `ignoring /docker-entrypoint-initdb.d/*`，容器内 init 目录为空 |
| PostgreSQL 表检查 | `select ... from sys_tenant/sys_user` | 失败，自动初始化后表不存在 |
| PostgreSQL 手动导入验证 | `docker cp ...001_foxden_platform_mvp.sql` 后 `psql -v ON_ERROR_STOP=1 -f` | 通过，SQL 可执行 |
| PostgreSQL 种子数据检查 | 查询 `sys_tenant`、`sys_user` | 通过，存在 `admin`、`demo`、`demo_admin` |
| Redis 探活 | `docker exec foxden-redis redis-cli -a foxden123 ping` | 通过，返回 `PONG` |
| MinIO 探活 | `curl http://127.0.0.1:9000/minio/health/live` | 通过，HTTP 200 |
| 后端端口探测 | `curl http://127.0.0.1:12003/auth/tenant/resolve?...` | 失败，连接 12003 端口失败 |
| H5 路由 HTTP | `curl http://127.0.0.1:12005/tenant/demo/login` | 通过，HTTP 200，返回 Vite 页面 |
| H5 代理 resolve | `curl http://127.0.0.1:12005/dev-api/auth/tenant/resolve?tenantCode=demo&host=127.0.0.1:12005` | 失败，HTTP 500，响应体为空 |
| H5 单测 | `npm run test:unit` in `foxden-h5` | 通过，1 个测试文件，2 个用例通过 |
| H5 类型检查 | `npm run type-check` in `foxden-h5` | 通过 |
| H5 构建 | `npm run build` in `foxden-h5` | 通过 |
| Gradle 后端启动前置 | `.\gradlew.bat --version` | 120 秒超时，`gradle-8.14.4-bin.zip.part` 仍为 0 字节 |

## 测试用例结果

| 用例 ID | 验收点 | 结果 | 证据 |
|---|---|---|---|
| API-P0-001 | Docker 全栈一键启动健康性 | FAIL | 完整 `up -d --build` 因 `foxden-admin` build context 缺失失败；基础设施仅部分可启动 |
| API-P0-002 | 平台管理员 `admin/admin123` 登录 | BLOCKED | 后端 12003/8081 未运行，Gradle 下载超时 |
| API-P0-003 | 登录鉴权失败处理 | BLOCKED | 后端未运行 |
| API-P0-004 | 创建套餐 | BLOCKED | 后端未运行 |
| API-P0-005 | 查询/修改/启停套餐 | BLOCKED | 后端未运行 |
| API-P0-006 | 创建租户并绑定套餐/域名 | BLOCKED | 后端未运行 |
| API-P0-007 | 启停租户 | BLOCKED | 后端未运行 |
| API-P0-008 | 创建租户管理员 | BLOCKED | 后端未运行 |
| API-P0-009 | `/auth/tenant/resolve` tenantCode 命中 | FAIL | H5 代理返回 HTTP 500；直接后端端口不可连接 |
| API-P0-010 | `/auth/tenant/resolve` 完整域名命中 | BLOCKED | 后端未运行；种子 `demo` 租户 domain 为空 |
| API-P0-011 | `/auth/tenant/resolve` base domain 回退命中 | BLOCKED | 后端未运行；`SAAS_BASE_DOMAIN` 未在运行环境验证 |
| API-P0-012 | 不存在租户错误区分 404 | BLOCKED | 后端未运行 |
| API-P0-013 | 停用租户错误区分 403 | BLOCKED | 后端未运行，当前种子无停用租户 |
| API-P0-014 | 过期租户错误区分 410 | BLOCKED | 后端未运行，当前种子无过期租户 |
| API-P0-015 | 租户端登录按钮只提示未启用 | PASS-PARTIAL | H5 HTTP 200、单测/type-check/build 通过；源码中按钮调用 `ElMessage.warning('租户登录功能未启用')`，浏览器自动化本轮未取得可读输出 |

## `/auth/tenant/resolve` 当前实际结果

### 直接后端请求

```http
GET http://127.0.0.1:12003/auth/tenant/resolve?tenantCode=demo&host=127.0.0.1:12005
```

实际结果：

```text
curl: (7) Failed to connect to 127.0.0.1 port 12003: Could not connect to server
```

### 经 H5 Vite 代理请求

```http
GET http://127.0.0.1:12005/dev-api/auth/tenant/resolve?tenantCode=demo&host=127.0.0.1:12005
```

实际响应：

```http
HTTP/1.1 500 Internal Server Error
Content-Type: text/plain
Transfer-Encoding: chunked
```

响应体为空。

### 初步归因

本轮证据更支持“Vite 代理目标 `http://127.0.0.1:12003` 未运行”：
- `foxden-h5/vite.config.ts` 将 `/dev-api` 代理到 `http://127.0.0.1:12003`。
- 本机没有 12003 监听端口。
- 直接请求 12003 连接失败。
- 经 12005 代理请求返回 500，符合代理上游不可达现象。

仍需后端在可运行环境下补充验证：
- `tenantCode=demo` 成功返回。
- 不存在租户返回 404。
- 停用租户返回 403。
- 过期租户返回 410。
- `host` 和 `SAAS_BASE_DOMAIN` 回退分支可用。

## Docker Compose 结论

当前 Compose 不满足“一键全栈启动”：
- Compose 文件语法可解析。
- 完整启动失败，因为 `foxden-admin`、`foxden-gateway`、`foxden-user`、`foxden-fund`、`foxden-game`、`foxden-web` 等 build context 在当前仓库不存在。
- 基础设施服务可单独启动，但 PostgreSQL init bind mount 在容器内为空，导致 `001_foxden_platform_mvp.sql` 没有被入口脚本执行。
- 同一 SQL 手动复制到容器后可以执行并生成种子数据，说明 SQL 质量不是当前阻塞点，阻塞点是 Compose 路径/挂载/启动编排。

## 缺陷

### DEFECT-P0-001 Docker 全栈一键启动失败

- 严重级别：P0
- 关联用例：API-P0-001
- 复现步骤：
  1. 在 `E:\SAAS\FoxDen` 执行 `docker compose -f .\docker\docker-compose.yml up -d --build`。
  2. 观察启动输出。
- 期望结果：PostgreSQL、Redis、MinIO、后端、总后台、租户端全部启动并可访问。
- 实际结果：构建失败，提示 `unable to prepare context: path "E:\SAAS\FoxDen\foxden-admin" not found`。
- 初步归属：DevOps/后端集成。

### DEFECT-P0-002 PostgreSQL 初始化脚本未通过 Compose 自动执行

- 严重级别：P0
- 关联用例：API-P0-001、API-P0-002
- 复现步骤：
  1. 执行 `docker compose -f .\docker\docker-compose.yml up -d postgres`。
  2. 查看 `docker logs foxden-postgres`。
  3. 执行 `docker exec foxden-postgres ls -la /docker-entrypoint-initdb.d`。
  4. 查询 `sys_tenant` 或 `sys_user`。
- 期望结果：`001_foxden_platform_mvp.sql` 被自动执行，表和种子数据存在。
- 实际结果：日志显示 `ignoring /docker-entrypoint-initdb.d/*`，容器内 init 目录为空，`sys_tenant/sys_user` 不存在。
- 初步归属：DevOps/Docker Desktop bind mount 配置。

### DEFECT-P0-003 H5 代理 `/auth/tenant/resolve` 返回 HTTP 500

- 严重级别：P0
- 关联用例：API-P0-009
- 复现步骤：
  1. 确认 H5 dev server 在 `127.0.0.1:12005` 运行。
  2. 执行 `curl -i "http://127.0.0.1:12005/dev-api/auth/tenant/resolve?tenantCode=demo&host=127.0.0.1:12005"`。
  3. 直接请求 `curl -i "http://127.0.0.1:12003/auth/tenant/resolve?tenantCode=demo&host=127.0.0.1:12005"`。
- 期望结果：代理请求返回 `demo` 租户信息。
- 实际结果：代理返回 HTTP 500，直接后端端口连接失败。
- 初步归属：后端运行环境/前端代理目标；当前证据优先指向后端未运行。

### DEFECT-P1-001 后端 Gradle 分发包下载阻塞

- 严重级别：P1
- 关联用例：全部后端 API 验收用例
- 复现步骤：
  1. 执行 `.\gradlew.bat --version`。
  2. 等待 120 秒。
- 期望结果：Gradle 版本输出并可继续启动后端。
- 实际结果：命令超时，`C:\Users\fortto\.gradle\wrapper\dists\gradle-8.14.4-bin\...\gradle-8.14.4-bin.zip.part` 为 0 字节。
- 初步归属：构建环境/网络依赖。

## Go/No-Go 建议

建议：No-Go。

理由：
- P0 Docker 全栈一键启动失败。
- PostgreSQL Compose 自动初始化失败，管理员/租户种子数据不会按一键启动自动就绪。
- 后端未能运行，`/auth/login`、套餐/租户/用户 CRUD、`/auth/tenant/resolve` 真实 API 分支均无法完成验收。
- 当前 `/auth/tenant/resolve` 经 H5 代理实际返回 HTTP 500，尚未达到 MVP 基础链路验收要求。

可转为 Conditional Go 的最低条件：
- 修复 Compose build context 和 PostgreSQL init bind mount。
- 提供可运行的后端 12003 或更新 H5 代理目标。
- 在可运行环境验证 `/auth/tenant/resolve` 的 200/404/403/410 分支。
- 完成 `admin/admin123` 登录和套餐/租户/租户管理员基础链路验收。

## 最终复测记录（2026-08-15）

### 复测结论

建议：Conditional Go。

说明：
- MVP 功能演示链路已具备：后端可连接，`/auth/tenant/resolve` 成功/错误分支可复现，`admin/admin123` 可登录，租户/套餐/用户列表接口可返回 MVP 数据，H5 代理可拿到 `demo/演示站点`。
- 仍不建议作为无条件 Go：未授权请求 `/system/tenant/list`、`/system/tenant/package/list`、`/system/user/list` 也返回数据；Compose 前端/后端镜像全量构建在本机 180 秒内未完成。

### Docker Compose 复测

| 项目 | 结果 | 证据 |
|---|---|---|
| `docker compose config` | PASS | Compose 可解析，默认服务已裁剪为 `postgres`、`redis`、`minio`、`admin`、`admin-web`、`h5-web` |
| Postgres init 脚本可见 | PASS | `docker exec docker-postgres-1 ls -la /docker-entrypoint-initdb.d` 可见 `001_foxden_platform_mvp.sql` |
| Postgres 自动初始化 | PASS | `sys_tenant` 可查到 `000000`、`demo`；`sys_user` 可查到 `admin`、`demo_admin`；`sys_tenant_package` 可查到 `基础版` |
| Redis | PASS | `docker exec docker-redis-1 redis-cli ping` 返回 `PONG` |
| MinIO | PASS | `GET http://127.0.0.1:9000/minio/health/live` 返回 HTTP 200 |
| Compose 全量 build | WARN | `docker compose build admin-web h5-web` 和 `docker compose build admin` 均在本机 180 秒内超时，未形成完整镜像构建完成证据 |

### `/auth/tenant/resolve` 复测

| 用例 | URL | 结果 |
|---|---|---|
| tenantCode 命中 | `/auth/tenant/resolve?tenantCode=demo` | PASS，HTTP 200，JSON `code=200`，`tenantId=demo`，`tenantName=演示站点`，`matchMode=TENANT_CODE` |
| base domain 回退命中 | `/auth/tenant/resolve?host=demo.localhost` | PASS，HTTP 200，JSON `code=200`，`matchMode=BASE_DOMAIN` |
| 不存在租户 | `/auth/tenant/resolve?tenantCode=not-exist` | PASS，HTTP 200，JSON `code=404`，`msg=租户不存在` |
| 停用租户 | `/auth/tenant/resolve?tenantCode=temp_disabled` | PASS，HTTP 200，JSON `code=403`，`msg=租户已停用` |
| 过期租户 | `/auth/tenant/resolve?tenantCode=temp_expired` | PASS，HTTP 200，JSON `code=410`，`msg=租户已过期` |
| H5 代理 resolve | `/dev-api/auth/tenant/resolve?tenantCode=demo&host=127.0.0.1:12005` | PASS，HTTP 200，JSON `code=200`，`tenantName=演示站点` |

注意：错误分支当前是 HTTP 传输状态 200，业务错误码在 JSON `code` 中体现。若产品/网关要求真实 HTTP 404/403/410，需要后端另行调整。

### 总后台核心链路复测

| 项目 | 结果 | 证据 |
|---|---|---|
| 验证码状态 | PASS | `GET /auth/code` 返回 `captchaEnabled=false` |
| 平台管理员登录 | PASS | `POST /auth/login` 使用 `admin/admin123` 返回 JSON `code=200` 和 `access_token` |
| 当前用户信息 | PASS | 带 `Authorization: Bearer <token>` 请求 `/system/user/getInfo` 返回 `admin`、`superadmin`、`*:*:*` |
| 租户列表 | PASS | 带 token 请求 `/system/tenant/list` 返回 `000000`、`demo` |
| 套餐列表 | PASS | 带 token 请求 `/system/tenant/package/list` 返回 `基础版` |
| 用户列表 | PASS | 带 token 请求 `/system/user/list` 返回 `admin`、`demo_admin` |
| 未授权访问管理列表 | FAIL/WARN | 不带 token 请求 `/system/tenant/list`、`/system/tenant/package/list`、`/system/user/list` 也返回 JSON `code=200` 和数据 |

### H5 复测

| 项目 | 结果 | 证据 |
|---|---|---|
| 路由可访问 | PASS | `GET http://127.0.0.1:12005/tenant/demo/login` 返回 HTTP 200 |
| 成功态数据来源 | PASS | H5 代理 `/dev-api/auth/tenant/resolve?...` 返回 `tenantName=演示站点` |
| Beta/未启用提示 | PASS-PARTIAL | `TenantLogin.vue` 成功态模板展示 `Beta`、`租户已识别，登录功能仍处于 Beta 预览`、`tenantStore.profile.tenantName`；登录按钮只调用 `showBetaNotice()`，该函数执行 `ElMessage.warning('租户登录功能未启用')` |
| 浏览器 DOM 自动化 | BLOCKED | Chrome headless `--dump-dom` 被当前执行策略拦截，未取得截图/DOM 证据 |

### 残余问题

#### DEFECT-P0-004 管理接口未授权可读

- 严重级别：P0（如面向共享/生产环境）；P1（如仅限本机演示并由项目经理接受）
- 复现步骤：
  1. 不携带 `Authorization`。
  2. 请求 `GET http://127.0.0.1:12003/system/tenant/list`。
  3. 请求 `GET http://127.0.0.1:12003/system/tenant/package/list`。
  4. 请求 `GET http://127.0.0.1:12003/system/user/list`。
- 期望结果：返回未登录或无权限错误。
- 实际结果：均返回 HTTP 200，JSON `code=200`，且包含租户/套餐/用户数据。
- 建议：后端确认 Sa-Token 注解拦截是否启用；若 MVP 演示临时放开，需要项目经理明确接受风险并限制环境暴露。

#### RISK-P1-002 Compose 全量镜像构建未在本机完成

- 现象：`docker compose build admin-web h5-web` 和 `docker compose build admin` 在 180 秒内超时。
- 影响：无法由 API 测试员独立确认 `docker compose up -d --build` 全量路径在本机完成。
- 缓解：后端已有 `bootJar` 和 live service 证据；DBA 已确认默认 Compose 裁剪和 init；建议由 DevOps/后端补充完整 compose build 日志或预构建镜像。

## 最终最终复测记录（2026-08-15）

### 复测结论

建议：Go。

项目经理确认两个残余风险已返工：
- 后端已修复未授权后台接口。
- DBA/环境已补齐 Compose 全量构建和临时端口启动证据。

API 测试员本轮只复核差异项，结果如下。

### 差异项复测

| 项目 | 结果 | 证据 |
|---|---|---|
| Compose 服务裁剪 | PASS | `docker compose -f .\docker\docker-compose.yml config --services` 只输出 `postgres`、`redis`、`admin`、`admin-web`、`h5-web`、`minio` |
| Compose 排除项 | PASS | 当前 config 未包含 `gateway`、`user`、`fund`、`game`、`rabbitmq`、`foxden_business` |
| 未登录租户列表 | PASS | 匿名 `GET /system/tenant/list` 返回 HTTP 200，body `code=401`，`msg=认证失败，无法访问系统资源` |
| 未登录套餐列表 | PASS | 匿名 `GET /system/tenant/package/list` 返回 HTTP 200，body `code=401` |
| 未登录用户列表 | PASS | 匿名 `GET /system/user/list` 返回 HTTP 200，body `code=401` |
| 管理员登录 | PASS | `POST /auth/login` 使用 `admin/admin123` 返回 body `code=200` 和 `access_token` |
| 带 token 租户列表 | PASS | `Authorization: Bearer <token>` 请求 `/system/tenant/list` 返回 body `code=200`，含 `000000`、`demo` |
| 带 token 套餐列表 | PASS | `Authorization: Bearer <token>` 请求 `/system/tenant/package/list` 返回 body `code=200`，含 `基础版` |
| 带 token 用户列表 | PASS | `Authorization: Bearer <token>` 请求 `/system/user/list` 返回 body `code=200`，含 `admin`、`demo_admin` |
| 匿名租户解析 | PASS | 匿名 `GET /auth/tenant/resolve?tenantCode=demo` 返回 body `code=200`，`tenantName=演示站点`，`matchMode=TENANT_CODE` |
| H5 代理解析 | PASS | `GET /dev-api/auth/tenant/resolve?tenantCode=demo&host=127.0.0.1:12005` 返回 body `code=200`，`tenantName=演示站点` |
| H5 页面入口 | PASS | `GET http://127.0.0.1:12005/tenant/demo/login` 返回 HTTP 200 |

### Compose 证据接受结论

接受 DBA/环境补充证据：
- `docker compose config` 通过。
- 默认服务仅保留 MVP 范围。
- `--no-cache build`：`admin-web`、`h5-web`、`admin` 均通过。
- `admin` 构建包含 Gradle `BUILD SUCCESSFUL` / `bootJar` 成功。
- full compose 使用临时端口启动通过：`admin`、`admin-web`、`h5-web` HTTP 200，Postgres/Redis healthy，DB 种子数据存在。

本轮本机差异复核未发现新的阻塞项。MVP v4 基础链路达到 Go 条件。
