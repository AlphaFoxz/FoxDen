# MVP v4 DBA W1 TODO

## 当前无 Compose Build 阻塞

`admin`、`admin-web`、`h5-web` 已完成 `--no-cache` 分服务构建验证，full compose 已完成临时端口启动验证。

## 待项目经理协调

1. 当前机器默认端口 `12003` 被现有 Java live service 占用。若要使用默认端口执行 `docker compose up`，需要先停止该 Java 服务；若不停止，可使用：

```powershell
$env:ADMIN_PUBLISHED_PORT='13003'
docker compose -f .\docker\docker-compose.yml up -d --build
```

2. CI/CD 构建 timeout 建议调整：

- `admin-web --no-cache` 实测约 259 秒，超过 180 秒。
- `admin --no-cache` 实测约 453 秒，超过 180 秒。
- 建议前端依赖、Cypress、Gradle wrapper、Gradle dependency cache 和 Docker build cache 做持久化缓存。

3. 后端/架构确认是否以当前 Kotlin/Jimmer 实体为准，重生成 `sql/schema/*.sql` 正式数据库基线。

## 兜底操作

PostgreSQL 自动初始化已通过镜像内置 SQL 修复。若需要在已有数据卷或异常环境中手动补导入，可执行：

```powershell
docker compose -f .\docker\docker-compose.yml up -d postgres
.\docker\postgres\import-init.ps1
```

该脚本会自动解析当前 Compose 项目的 `postgres` 容器 ID，并执行：

```powershell
docker cp .\docker\postgres\init\001_foxden_platform_mvp.sql <postgres-container>:/tmp/001_foxden_platform_mvp.sql
docker exec <postgres-container> psql -v ON_ERROR_STOP=1 -U postgres -d foxden_platform -f /tmp/001_foxden_platform_mvp.sql
```

## 验收复跑入口

```powershell
docker compose -f .\docker\docker-compose.yml config
docker compose -f .\docker\docker-compose.yml build --no-cache admin-web
docker compose -f .\docker\docker-compose.yml build --no-cache h5-web
docker compose -f .\docker\docker-compose.yml build --no-cache admin
docker compose -f .\docker\docker-compose.yml up -d --build --wait
```

如果默认端口冲突，先设置对应 `*_PUBLISHED_PORT` 环境变量再启动。
