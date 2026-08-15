# MVP v4 DBA W1 Alignment

## 原始需求

完成 FoxDen MVP v4 W1 数据库确认与初始化方案，复用现有模块和表，不新建 `plt_tenant`，第一阶段只使用 `foxden_platform`，不创建 `foxden_business`。

## 项目理解

- 后端入口：`foxden-app/foxden-app-admin`。
- 系统域：`foxden-domain-system`。
- 租户域：`foxden-domain-tenant`。
- 目标表：`sys_tenant`、`sys_tenant_package`、`sys_user`、`sys_menu`、`sys_role` 及用户/角色/菜单/部门关联表。
- PostgreSQL 为目标数据库，开发密码按决策使用 `123456`，生产通过 `${POSTGRES_PASSWORD}` 注入。

## 边界确认

- 包含：DDL 审查、索引/唯一约束建议、开发初始化 SQL、默认账号和验证命令。
- 不包含：业务投注、资金、游戏、代理、客服、会员注册、`foxden_business`、`plt_tenant`。
- 本次初始化脚本用于开发环境启动库，不替代正式生产迁移基线。

## DDL 实证发现

- `sql/schema/sys_tenant.sql` 包含 `tenant_id`、`domain`、`package_id`、`status`、`expire_time` 字段，但缺少业务唯一约束和查询索引，且 `del_flag` 为 `BOOLEAN`，与运行时代码使用 `"0"/"1"` 字符串不一致。
- `sql/schema/sys_tenant_package.sql` 使用 `id` 主键，但实体使用 `package_id`。
- `sql/schema/sys_user.sql` 使用 `id` 主键，但实体和服务 SQL 使用 `user_id`。
- `sql/schema/sys_menu.sql` 使用 `id`、`frame`、`cache`，但实体使用 `menu_id`、`is_frame`、`is_cache`。
- `sql/schema/all-tables.sql` 的关联表为 `rel_role_menu`、`rel_user_role` 等，但运行时代码硬编码 `sys_role_menu`、`sys_user_role`、`sys_role_dept`、`sys_user_post`。

## 疑问与处理

- 疑问：旧 `sql/schema` 是否仍作为正式 DDL 基线。处理：本次不直接改旧 schema，新增 Docker 开发初始化脚本，并在 TODO 中要求后端/架构确认正式基线。
- 疑问：Docker 中非 MVP 服务仍引用 `foxden_business`。处理：数据库服务不创建 `foxden_business`，但保留该 Compose 风险给项目经理/DevOps 裁决。
