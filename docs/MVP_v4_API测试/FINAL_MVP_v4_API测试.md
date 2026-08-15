# MVP v4 API 验收总结

## 结论

本轮建议 No-Go。

可执行部分显示：H5 项目自身质量门禁通过，H5 路由 `/tenant/demo/login` 返回 HTTP 200；PostgreSQL、Redis、MinIO 可作为单独基础设施容器启动；`001_foxden_platform_mvp.sql` 手动导入可执行并生成 `admin`、`demo`、`demo_admin` 种子数据。

阻塞部分显示：完整 Docker Compose 一键启动失败，PostgreSQL 初始化脚本未通过 Compose 自动挂载执行，后端端口未运行且 Gradle 下载超时，导致 `/auth/login`、`/system/tenant/*`、`/system/tenant/package/*`、`/system/user/*`、`/auth/tenant/resolve` 的真实 API 验收无法完成。

## 关键证据

- `docker compose -f .\docker\docker-compose.yml config`：通过。
- `docker compose -f .\docker\docker-compose.yml up -d --build`：失败，`E:\SAAS\FoxDen\foxden-admin` 不存在。
- `docker compose -f .\docker\docker-compose.yml up -d postgres redis minio`：基础设施可启动。
- `docker logs foxden-postgres`：显示 `ignoring /docker-entrypoint-initdb.d/*`。
- `docker exec foxden-postgres ls -la /docker-entrypoint-initdb.d`：容器内目录为空。
- 手动 `docker cp` + `psql -v ON_ERROR_STOP=1 -f`：SQL 导入成功。
- `curl http://127.0.0.1:12005/tenant/demo/login`：HTTP 200。
- `curl http://127.0.0.1:12005/dev-api/auth/tenant/resolve?...`：HTTP 500。
- `curl http://127.0.0.1:12003/auth/tenant/resolve?...`：连接失败。
- `npm run test:unit`、`npm run type-check`、`npm run build` in `foxden-h5`：通过。
- `.\gradlew.bat --version`：120 秒超时。

## 风险判断

当前最大风险不是某个业务接口断言失败，而是验收环境不可复现：
- Compose 指向不存在的服务目录，无法构建后端、网关、管理端。
- E 盘 bind mount 导致 Postgres 初始化目录在容器内为空，数据库不会自动具备 MVP 种子数据。
- H5 代理目标后端不可达，`/auth/tenant/resolve` 的 HTTP 500 暂不能证明接口逻辑错误，但已经证明当前联调链路不可用。

## 后续验收入口

修复环境后，从以下 P0 用例重新执行：
- API-P0-001 Docker 全栈一键启动健康性。
- API-P0-002 平台管理员 `admin/admin123` 登录。
- API-P0-004 到 API-P0-008 套餐、租户、租户管理员链路。
- API-P0-009 到 API-P0-014 `/auth/tenant/resolve` 成功和错误分支。
- API-P0-015 租户端登录按钮未启用提示。

## 最终复测结论（2026-08-15）

建议：Conditional Go。

已满足 MVP 功能演示链路：
- `docker compose config` 通过，默认服务已裁剪为 MVP 服务。
- Postgres 初始化脚本已内置到镜像并自动执行，能查到 `admin`、`demo`、`demo_admin`、`基础版`。
- 后端 `127.0.0.1:12003` 可连接。
- `/auth/tenant/resolve` 成功和错误分支均可复现：`demo` 成功、`demo.localhost` base domain 回退成功、`not-exist` 返回业务码 404、`temp_disabled` 返回业务码 403、`temp_expired` 返回业务码 410。
- `admin/admin123` 登录成功并返回 token。
- 带 token 访问租户、套餐、用户列表均返回 MVP 数据。
- H5 `/tenant/demo/login` 路由 HTTP 200，代理 resolve 返回 `演示站点`，组件成功态保持 Beta/未启用提示逻辑。

残余条件：
- 管理接口不带 token 也能读取租户/套餐/用户列表。若用于共享环境或对外演示，这是 No-Go；若仅限本机 MVP 功能演示，可由项目经理接受为 Conditional Go 风险。
- Compose 全量镜像构建在本机 180 秒内未完成，仍需后端/DevOps 提供完整 build 日志或预构建镜像证据。

## 最终最终复测结论（2026-08-15）

建议：Go。

两个残余风险已返工并完成差异复测：
- 未登录后台接口已返回 body `code=401`，不再泄露租户/套餐/用户列表。
- 带 `Authorization: Bearer <token>` 后，租户/套餐/用户列表均返回 body `code=200` 和 MVP 数据。
- 匿名 `/auth/tenant/resolve?tenantCode=demo` 仍返回 body `code=200`，`tenantName=演示站点`。
- H5 代理 resolve 仍返回 `demo/演示站点`，`/tenant/demo/login` 仍 HTTP 200。
- Compose 当前配置只包含 `postgres`、`redis`、`admin`、`admin-web`、`h5-web`、`minio`，不再包含非 MVP 服务；DBA/环境提供的 `--no-cache build` 和 full compose 临时端口启动证据可接受。

最终判断：FoxDen MVP v4 基础链路满足发布/演示 Go 条件。
