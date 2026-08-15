# FoxDen MVP v4 Production Deployment Plan

> 本文只提供生产配置方案和操作指引，不实际部署。

## 范围

生产模板只覆盖 MVP v4：

- `postgres`
- `redis`
- `minio`
- `admin`
- `admin-web`
- `h5-web`

生产模板不包含 `gateway`、`user`、`fund`、`game`、`rabbitmq`，不创建 `foxden_business`，不创建 `plt_tenant`。

## 文件

- Compose 模板：`docker/docker-compose.prod.yml`
- 环境变量示例：`.env.production.example`
- 当前范围说明：`docs/SAAS_BETTING_PLATFORM/CURRENT_SCOPE.md`

生产使用前复制环境变量文件：

```powershell
Copy-Item .env.production.example .env.production
```

然后把所有 `CHANGE_ME` 替换为生产值。真实 `.env.production` 不得提交。

## Config 验证

```powershell
docker compose --env-file .env.production.example -f docker/docker-compose.prod.yml config
```

该命令只验证模板渲染，不执行部署。

## 域名策略

建议域名：

- 管理后台：`admin.${SAAS_BASE_DOMAIN}`
- H5 租户入口：`*.${SAAS_BASE_DOMAIN}`
- API：`api.${SAAS_BASE_DOMAIN}`
- MinIO API：`s3.${SAAS_BASE_DOMAIN}`
- MinIO Console：`minio.${SAAS_BASE_DOMAIN}`

生产租户识别规则：

1. 优先使用请求 Host 精确匹配 `sys_tenant.domain`。
2. 如果 `sys_tenant.domain` 未命中，回退解析 `{code}.${SAAS_BASE_DOMAIN}` 中的 `{code}`。
3. 解析出的 `{code}` 对应 `sys_tenant.tenant_id`。
4. 未命中、禁用或过期租户必须拒绝登录。

示例：

- `demo.example.com` 回退解析为 `tenant_id=demo`。
- `vip.example.net` 若已配置在 `sys_tenant.domain`，优先按完整域名命中，不依赖 base domain。

## Nginx 反代

生产建议在 Compose 外层部署独立 Nginx、OpenResty、Ingress 或云负载均衡，TLS 在外层终止，容器端口只绑定 `127.0.0.1`。

示例 Nginx 片段：

```nginx
server {
    listen 80;
    server_name admin.example.com *.example.com api.example.com s3.example.com minio.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name admin.example.com;

    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location /prod-api/ {
        proxy_pass http://127.0.0.1:12003/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}

server {
    listen 443 ssl http2;
    server_name *.example.com;

    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:12003/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}

server {
    listen 443 ssl http2;
    server_name s3.example.com;

    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    client_max_body_size 200m;

    location / {
        proxy_pass http://127.0.0.1:9000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}

server {
    listen 443 ssl http2;
    server_name minio.example.com;

    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:9001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

## TLS

- 使用正式 CA 证书，建议 `admin.${SAAS_BASE_DOMAIN}`、`api.${SAAS_BASE_DOMAIN}`、`s3.${SAAS_BASE_DOMAIN}`、`minio.${SAAS_BASE_DOMAIN}` 和 `*.${SAAS_BASE_DOMAIN}` 统一覆盖。
- 强制 HTTP 到 HTTPS。
- TLS 私钥权限限制为 root 或专用部署用户可读。
- 证书自动续期后执行 `nginx -t` 和 reload。

## 密钥管理

- `.env.production` 只保存在生产主机或密钥管理系统中，不提交 Git。
- `POSTGRES_PASSWORD`、`REDIS_PASSWORD`、`MINIO_ROOT_PASSWORD` 必须使用 32 位以上随机强密码。
- `MINIO_ROOT_USER` 不使用默认 `minioadmin`。
- CI/CD 注入镜像 tag 和 secret，不在 Compose 文件中硬编码。
- 定期轮换数据库、Redis、MinIO 和 TLS 相关密钥。

## 备份

PostgreSQL 逻辑备份：

```bash
docker compose --env-file .env.production -f docker/docker-compose.prod.yml exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d foxden_platform -Fc > backup/postgres/foxden_platform_$(date +%Y%m%d_%H%M%S).dump
```

PostgreSQL 恢复演练：

```bash
docker compose --env-file .env.production -f docker/docker-compose.prod.yml exec -T postgres \
  pg_restore -U "$POSTGRES_USER" -d foxden_platform --clean --if-exists < backup/postgres/foxden_platform_YYYYMMDD_HHMMSS.dump
```

MinIO 备份建议使用 `mc mirror` 到独立对象存储或备份盘：

```bash
mc alias set foxden-minio https://s3.example.com "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"
mc mirror --overwrite foxden-minio/ backup/minio/
```

Redis 持久化：

- Compose 已启用 AOF。
- 备份 `redis-data` volume 前先确认 RDB/AOF 已落盘。

备份要求：

- 至少每日全量备份 PostgreSQL。
- 备份文件加密存储。
- 至少保留 7 天日备、4 周周备、3 个月月备。
- 每次发布前做一次可恢复备份。

## 回滚

发布前记录当前镜像：

```bash
docker compose --env-file .env.production -f docker/docker-compose.prod.yml images
```

回滚步骤：

1. 将 `.env.production` 中 `ADMIN_IMAGE`、`ADMIN_WEB_IMAGE`、`H5_WEB_IMAGE` 改回上一版本不可变 tag。
2. 执行：

```bash
docker compose --env-file .env.production -f docker/docker-compose.prod.yml pull
docker compose --env-file .env.production -f docker/docker-compose.prod.yml up -d
```

3. 验证 `admin`、`admin-web`、`h5-web` 健康和登录链路。
4. 如果数据库迁移已执行且不可逆，必须按迁移回滚脚本或备份恢复方案处理，不能只回滚镜像。

## 启动前检查

```bash
docker compose --env-file .env.production -f docker/docker-compose.prod.yml config
docker compose --env-file .env.production -f docker/docker-compose.prod.yml pull
docker compose --env-file .env.production -f docker/docker-compose.prod.yml up -d --wait
docker compose --env-file .env.production -f docker/docker-compose.prod.yml ps
```

## 残余 TODO

- 当前仓库未提供 `application-prod.yaml`，生产启动前需要后端补正式 prod profile，或确认所有 prod 配置均由环境变量覆盖。
- Redis 生产密码启用后，需要后端确认 Redisson 密码绑定是否完整。
- 生产镜像仓库、不可变 tag、镜像签名和漏洞扫描策略待 DevOps 确认。
- 备份目标存储、保留周期和恢复演练负责人待项目经理确认。
