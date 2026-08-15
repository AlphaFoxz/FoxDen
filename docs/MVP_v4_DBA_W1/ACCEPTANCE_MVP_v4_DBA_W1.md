# MVP v4 DBA W1 Acceptance

## 完成情况

- [x] 审查 `sys_tenant`、`sys_tenant_package`、`sys_user`、菜单/角色/用户关联表 DDL。
- [x] 明确补充 `tenant_id`、`domain`、`package_id`、`status`、`expire_time` 相关索引/唯一约束。
- [x] 新增开发初始化 SQL：`docker/postgres/init/001_foxden_platform_mvp.sql`。
- [x] 初始化平台管理员、基础版套餐、demo 租户、demo 管理员、必要菜单权限。
- [x] 确认不创建 `foxden_business`，不创建 `plt_tenant`。
- [x] 裁剪默认 `docker/docker-compose.yml` 到 MVP 启动范围。
- [x] 修复 PostgreSQL 自动初始化 SQL 可见性，改为在 Postgres 镜像构建时复制到 `/docker-entrypoint-initdb.d/`。
- [x] 提供 PostgreSQL 初始化兜底导入脚本：`docker/postgres/import-init.ps1`。
- [x] 补齐 `admin`、`admin-web`、`h5-web` 分服务 build 证据。
- [x] 补齐 full compose 启动和访问端口证据。

## Compose 验收

- `docker compose -f .\docker\docker-compose.yml config` 通过。
- 默认服务范围：`postgres`、`redis`、`minio`、`admin`、`admin-web`、`h5-web`。
- 默认 Compose 不包含 `gateway`、`user`、`fund`、`game`、`rabbitmq`，不引用 `foxden_business`。
- 构建上下文：
  - `admin`: `../foxden-app/foxden-app-admin`
  - `admin-web`: `../vue`
  - `h5-web`: `../foxden-h5`

## Build 验收

`--no-cache` 分服务构建结果：

- `admin-web`: 通过，约 259 秒。
- `h5-web`: 通过，约 38 秒。
- `admin`: 通过，约 453 秒；Gradle `BUILD SUCCESSFUL in 6m 59s`。

结论：180 秒超时是冷构建耗时问题，不是镜像构建失败。

## PostgreSQL 自动初始化验收

已使用新数据卷验证：

- 容器内 `/docker-entrypoint-initdb.d` 可见 `001_foxden_platform_mvp.sql`。
- 数据库查询只返回 `foxden_platform`，未创建 `foxden_business`。
- `sys_tenant` 返回 `000000 / FoxDen 平台` 与 `demo / 演示站点`。
- `sys_user` 返回 `admin` 与 `demo_admin`。

## Full Compose 验收

默认端口 `12003` 在本机被现有 Java live service 占用。Compose 已支持宿主机端口环境变量覆盖，默认值不变。

使用临时端口复验：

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

- `postgres`、`redis` healthy。
- `admin`、`admin-web`、`h5-web` 容器运行。
- `http://localhost:13003` 返回 HTTP 200。
- `http://localhost:13000` 返回 HTTP 200。
- `http://localhost:13001` 返回 HTTP 200。
- 后端日志显示 `Tomcat started on port 12003` 与 `FoxDen Admin启动成功`。
