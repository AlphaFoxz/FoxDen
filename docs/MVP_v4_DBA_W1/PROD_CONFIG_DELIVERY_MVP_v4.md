# MVP v4 Production Config Delivery

## 新增/修改文件

- 新增：`docker/docker-compose.prod.yml`
- 新增：`.env.production.example`
- 新增：`docs/SAAS_BETTING_PLATFORM/PROD_DEPLOY.md`
- 新增：`docs/SAAS_BETTING_PLATFORM/CURRENT_SCOPE.md`
- 修改：`docs/SAAS_BETTING_PLATFORM/README.md`

## Compose Config 验证

命令：

```powershell
docker compose --env-file .env.production.example -f docker/docker-compose.prod.yml config
```

结果：通过。

生产模板服务范围保持 MVP：

- `postgres`
- `redis`
- `minio`
- `admin`
- `admin-web`
- `h5-web`

未加入 `gateway/user/fund/game/rabbitmq`，未创建或引用 `foxden_business`。

## 生产部署说明覆盖点

`docs/SAAS_BETTING_PLATFORM/PROD_DEPLOY.md` 已覆盖：

- Nginx 反代示例。
- TLS 证书和 HTTPS 策略。
- 域名策略。
- 生产租户识别：先匹配 `sys_tenant.domain`，失败后回退 `{code}.${SAAS_BASE_DOMAIN}`。
- PostgreSQL、MinIO、Redis 备份。
- 镜像和数据库回滚。
- `.env.production` 密钥管理。
- 明确只提供配置方案，不实际部署。

## 残余 TODO

- 当前仓库未提供 `application-prod.yaml`，生产启动前需要后端补正式 prod profile，或确认所有 prod 配置均由环境变量覆盖。
- Redis 生产密码启用后，需要后端确认 Redisson 密码绑定是否完整。
- 生产镜像仓库、不可变 tag、镜像签名和漏洞扫描策略待 DevOps 确认。
- 备份目标存储、保留周期和恢复演练负责人待项目经理确认。
