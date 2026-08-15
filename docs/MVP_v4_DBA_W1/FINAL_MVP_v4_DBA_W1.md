# MVP v4 DBA W1 Final

## 变更文件清单

- `docker/docker-compose.yml`
- `docker/postgres/Dockerfile`
- `docker/postgres/init/001_foxden_platform_mvp.sql`
- `docker/postgres/import-init.ps1`
- `foxden-app/foxden-app-admin/Dockerfile`
- `foxden-app/foxden-app-admin/src/main/resources/application-dev.yaml`
- `vue/Dockerfile`
- `vue/nginx.conf`
- `foxden-h5/Dockerfile`
- `foxden-h5/nginx.conf`
- `docs/MVP_v4_DBA_W1/ALIGNMENT_MVP_v4_DBA_W1.md`
- `docs/MVP_v4_DBA_W1/CONSENSUS_MVP_v4_DBA_W1.md`
- `docs/MVP_v4_DBA_W1/DESIGN_MVP_v4_DBA_W1.md`
- `docs/MVP_v4_DBA_W1/TASK_MVP_v4_DBA_W1.md`
- `docs/MVP_v4_DBA_W1/ACCEPTANCE_MVP_v4_DBA_W1.md`
- `docs/MVP_v4_DBA_W1/TODO_MVP_v4_DBA_W1.md`
- `docs/MVP_v4_DBA_W1/FINAL_MVP_v4_DBA_W1.md`
- `docs/MVP_v4_DBA_W1/COMPOSE_BUILD_EVIDENCE_MVP_v4_DBA_W1.md`

## DDL 审查结论

- `sys_tenant` 满足 MVP 租户识别字段要求；初始化脚本补充 `tenant_id` 唯一约束、`domain` 条件唯一约束，以及 `package_id/status/expire_time` 访问索引。
- `sys_tenant_package` 使用 `package_id` 作为套餐主键，满足 demo 租户套餐绑定。
- `sys_user` 使用 `user_id` 作为用户主键，初始化 `admin` 与 `demo_admin`。
- 菜单、角色、用户关联表使用 FoxDen 运行时代码需要的 `sys_menu`、`sys_role`、`sys_user_role`、`sys_role_menu`。
- 初始化脚本只创建并初始化 `foxden_platform`；不创建 `foxden_business`，不创建 `plt_tenant`。

## 初始化数据说明

- 平台管理员：`admin / admin123`，租户 `000000`。
- 默认套餐：`基础版`，绑定 MVP 系统菜单权限。
- 演示租户：`tenant_id=demo`，`company_name=演示站点`，`domain=''`。
- 租户管理员：`demo_admin / 123456`，租户 `demo`。
- 客户端：`client_id=e5cd7e4891bf95d1d19206ce24a7b32e`，支持 `password` grant。

## Compose Config 结果

`docker compose -f .\docker\docker-compose.yml config` 通过。

默认服务范围：

- `postgres`
- `redis`
- `minio`
- `admin`
- `admin-web`
- `h5-web`

默认 Compose 不包含 `gateway`、`user`、`fund`、`game`、`rabbitmq`，不引用 `foxden_business`。

构建上下文：

- `admin`: `../foxden-app/foxden-app-admin`
- `admin-web`: `../vue`
- `h5-web`: `../foxden-h5`

默认宿主机端口保持不变，并支持环境变量覆盖：

- `POSTGRES_PUBLISHED_PORT:-5432`
- `REDIS_PUBLISHED_PORT:-6379`
- `MINIO_API_PUBLISHED_PORT:-9000`
- `MINIO_CONSOLE_PUBLISHED_PORT:-9001`
- `ADMIN_PUBLISHED_PORT:-12003`
- `ADMIN_WEB_PUBLISHED_PORT:-3000`
- `H5_WEB_PUBLISHED_PORT:-3001`

## 分服务 Build 结果

使用 `--no-cache` 复测，避免仅依赖缓存结论：

```powershell
docker compose -f .\docker\docker-compose.yml build --no-cache --progress plain admin-web
docker compose -f .\docker\docker-compose.yml build --no-cache --progress plain h5-web
docker compose -f .\docker\docker-compose.yml build --no-cache --progress plain admin
```

结果：

- `admin-web`: 通过，总耗时约 259 秒。主要耗时为 `npm install --legacy-peer-deps`，超过 180 秒但非失败。
- `h5-web`: 通过，总耗时约 38 秒，`vue-tsc --noEmit && vite build` 成功。
- `admin`: 通过，总耗时约 453 秒；Gradle 输出 `BUILD SUCCESSFUL in 6m 59s`，`bootJar` 成功。

结论：此前 180 秒内超时是冷构建耗时导致，不是 admin、admin-web、h5-web 镜像构建失败。

## Full Compose 启动结果

本机默认 `12003` 已被现有 Java live service 占用：

```text
TCP 0.0.0.0:12003 LISTENING 26340
ProcessName=java
```

为不干扰现有 live service，使用端口覆盖完成 full stack 启动验证：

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

启动结果：

- `postgres`: `15433->5432`，healthy。
- `redis`: `16380->6379`，healthy。
- `minio`: `19000->9000`，`19001->9001`。
- `admin`: `13003->12003`，容器运行，日志显示 Tomcat 12003 启动完成。
- `admin-web`: `13000->80`，容器运行。
- `h5-web`: `13001->80`，容器运行。

访问验证：

- `http://localhost:13003`: HTTP 200。
- `http://localhost:13000`: HTTP 200。
- `http://localhost:13001`: HTTP 200。

PostgreSQL 种子数据验证：

- `sys_tenant` 返回 `000000 / FoxDen 平台` 与 `demo / 演示站点`。
- `sys_user` 返回 `admin` 与 `demo_admin`。

## PostgreSQL 初始化证明

PostgreSQL 不依赖 Windows E 盘 bind mount 暴露 init SQL；`docker/postgres/Dockerfile` 在构建镜像时执行：

```dockerfile
COPY init/*.sql /docker-entrypoint-initdb.d/
```

实测容器内可见：

```text
/docker-entrypoint-initdb.d/001_foxden_platform_mvp.sql
```

实测查询结论：

- `pg_database` 只存在 `foxden_platform`，不存在 `foxden_business`。
- `sys_tenant` 包含 `000000 / FoxDen 平台` 与 `demo / 演示站点`。
- `sys_user` 包含 `admin` 与 `demo_admin`。

## 风险/阻塞项

- 当前无 Compose build 阻塞。
- 默认端口 `12003` 在本机被现有 Java live service 占用；默认 `docker compose up` 在该机器上可能因端口冲突失败。可停止现有 Java 服务，或使用 `ADMIN_PUBLISHED_PORT` 覆盖宿主机端口。
- `admin-web` 冷构建超过 180 秒，建议 CI/CD 对前端依赖安装和 Cypress 缓存设置更长 timeout 或持久化缓存。
- `admin` 冷构建超过 180 秒，建议 CI/CD 对 Gradle wrapper、Gradle dependency cache 和 Docker build cache 设置更长 timeout 或持久化缓存。
- `sql/schema` 历史 DDL 与当前 Kotlin/Jimmer 运行时代码仍有差异，后续正式基线建议由后端/架构统一重生成。
