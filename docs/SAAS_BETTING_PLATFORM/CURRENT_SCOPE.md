# FoxDen MVP v4 Current Scope

## 当前执行范围

本目录早期文档包含长期 SaaS 投注平台规划，其中有网关、用户服务、资金服务、游戏服务、支付、客服、会员注册、`foxden_business` 等内容。MVP v4 当前不执行这些长期范围。

当前 MVP v4 默认交付范围为：

- 单应用后端：`foxden-app/foxden-app-admin`，承载 `foxden-app-system`。
- 前端：`vue` 管理后台、`foxden-h5` H5。
- 基础设施：PostgreSQL、Redis、MinIO。
- 数据库：只使用 `foxden_platform`。
- 租户模型：复用 `sys_tenant`、`sys_tenant_package`、`sys_user`。
- 演示租户：`tenant_id=demo`，开发环境 `domain=''`。

## 当前明确排除

- 不引入 `gateway`、`user`、`fund`、`game`、`rabbitmq` 到默认 Compose。
- 不创建 `foxden_business`。
- 不创建 `plt_tenant`。
- 不实现业务投注、资金、游戏、代理、客服、会员注册、支付通道。

## 旧文档使用方式

- `PROJECT_PLAN.md`、`TASKS.md`、`TECH_ARCHITECTURE.md`、`MULTI_TENANT_DESIGN.md` 中的 345 人天、微服务、支付、游戏和业务库内容仅作长期参考。
- 当前 MVP v4 执行、验收和部署，以 `CURRENT_SCOPE.md`、`PROD_DEPLOY.md`、`docker/docker-compose.yml`、`docker/docker-compose.prod.yml` 和 `docs/MVP_v4_DBA_W1/` 为准。
