# MVP v4 API 测试任务对齐

## 任务信息

- 任务来源：项目经理任务 `01a000b2-fe16-72e2-8945-016da25e6faf`
- 执行身份：API 测试员
- 当前阶段：测试准备，等待后端、前端、DBA 完成报告后执行验收
- 创建日期：2026-08-15

## 原始需求

为 FoxDen MVP v4 基础链路设计并执行可复现验收测试，在开发岗位完成后输出 Go/No-Go 报告。

测试范围：
- `/auth/login` 平台管理员登录
- `/auth/tenant/list`
- `/auth/tenant/resolve` 新增
- `/system/tenant/*` 租户 CRUD、启停、域名
- `/system/tenant/package/*` 套餐 CRUD
- `/system/user/*` 后台用户和租户管理员相关
- Docker 全栈一键启动后健康性检查
- 租户端 `/tenant/demo/login` 展示链路

明确边界：
- 不测投注、充值、提现、游戏、代理、客服、会员注册。
- 本阶段只准备测试矩阵，不执行最终验收。
- 遇到阻塞、跨岗位依赖、需求歧义或验收争议，先汇报项目经理。

## 项目理解

当前仓库是 Gradle Kotlin 多模块后端与 Vue 前端组合：
- 后端模块位于 `foxden-app`、`foxden-common`、`foxden-domain`。
- 前端位于 `vue`，接口封装位于 `vue/src/api`。
- Docker 配置位于 `docker/docker-compose.yml`。
- API 清单位于 `docs/API_LIST.md`。

当前代码中已确认：
- `/auth/login`、`/auth/tenant/list` 在 `AuthController` 中存在。
- `/system/tenant/*` 在 `SysTenantController` 中存在。
- `/system/tenant/package/*` 在 `SysTenantPackageController` 中存在。
- `/system/user/*` 在 `SysUserController` 中存在。
- `/auth/tenant/resolve` 暂未在当前检索到的 `AuthController` 中出现，按本次新增接口纳入待验收。
- `/tenant/demo/login` 当前检索未命中，按前端新增展示链路纳入待验收。

## 已确认验收重点

1. Docker 启动后 PostgreSQL、Redis、MinIO、后端、总后台、租户端可访问。
2. 平台管理员 `admin/admin123` 可登录。
3. 可创建套餐、创建租户、设置域名、启停租户、创建租户管理员。
4. `/auth/tenant/resolve` 支持 `tenantCode` 命中、完整域名命中、`{code}.${SAAS_BASE_DOMAIN}` 回退命中。
5. 不存在、停用、过期租户返回可区分错误。
6. 租户端登录按钮只提示未启用，不应误判为真实登录完成。

## 关键输入依赖

执行前需要开发岗位提供：
- 后端：最终 API base URL、登录请求是否启用 `ApiEncrypt`、`/auth/tenant/resolve` 请求/响应契约、错误码枚举、种子数据或初始化脚本。
- 前端：总后台访问 URL、租户端访问 URL、`/tenant/demo/login` 实际路由、登录按钮未启用提示文案。
- DBA：初始化数据库方案、默认管理员账号确认、租户状态/过期字段含义、测试数据清理方式。
- 项目经理：本轮是否以 Docker Compose 为唯一启动方式，以及 Go/No-Go 阈值。

## 当前风险和疑问

| 优先级 | 问题 | 当前判断 | 需要谁确认 |
|---|---|---|---|
| P0 | 当前 `docker/docker-compose.yml` 引用 `../foxden-gateway`、`../foxden-admin`、`../foxden-web`、`../foxden-h5` 等目录，当前仓库根目录未直接看到这些目录 | Docker 一键启动可能需要 DevOps/后端更新或说明 | 项目经理、后端 |
| P0 | `/auth/tenant/resolve` 未在当前代码中检索到 | 新增接口完成前不可执行 | 后端 |
| P0 | `/tenant/demo/login` 未在当前前端路由中检索到 | 新增展示链路完成前不可执行 | 前端 |
| P1 | `/auth/login` 标注 `@ApiEncrypt`，前端 `.env.development` 开启加密 | API 自动化需明确加密调用方式或提供测试开关 | 后端、前端 |
| P1 | Go/No-Go 阈值未明确 | 暂按 P0 全通过、无阻塞缺陷作为 Go 条件 | 项目经理 |
