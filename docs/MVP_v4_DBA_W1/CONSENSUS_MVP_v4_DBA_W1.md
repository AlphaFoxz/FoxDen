# MVP v4 DBA W1 Consensus

## 需求描述

为 FoxDen MVP v4 W1 提供 PostgreSQL 开发初始化能力，围绕单应用 `foxden-app-admin` 和平台库 `foxden_platform` 初始化系统/租户所需基础表、索引、唯一约束和种子数据。

## 验收标准

- Docker Postgres 只初始化 `foxden_platform`，不创建 `foxden_business`。
- 初始化 SQL 不创建 `plt_tenant`。
- 默认账号可查询到：
  - 平台管理员：`admin / admin123`，租户 `000000`。
  - 演示租户管理员：`demo_admin / 123456`，租户 `demo`。
- 演示租户：`tenant_id=demo`，`company_name=演示站点`，`domain=''`。
- 默认套餐：`基础版`，绑定 MVP 系统菜单权限。
- DDL 包含 `tenant_id`、`domain`、`package_id`、`status`、`expire_time` 相关索引/唯一约束。

## 技术方案

- 使用 `docker/postgres/init/001_foxden_platform_mvp.sql` 初始化开发库。
- 使用 `pgcrypto` 的 `crypt(..., gen_salt('bf', 10))` 生成 BCrypt 兼容密码哈希。
- DDL 以当前 Kotlin/Jimmer 实体和硬编码 SQL 为准：
  - 用户主键：`sys_user.user_id`。
  - 角色主键：`sys_role.role_id`。
  - 菜单主键：`sys_menu.menu_id`。
  - 套餐主键：`sys_tenant_package.package_id`。
  - 关联表：`sys_user_role`、`sys_role_menu`、`sys_role_dept`、`sys_user_post`。
  - 逻辑删除：`del_flag TEXT`，值为 `"0"`/`"1"`。

## 技术约束

- 开发环境密码默认 `123456`。
- 生产环境必须通过 `${POSTGRES_PASSWORD}` 提供密码。
- 初始化脚本不放业务库、不放敏感生产密钥。
- 正式迁移时，索引创建应使用 `CREATE INDEX CONCURRENTLY` 或停机窗口策略；开发初始化可使用普通索引。

## 不确定性状态

关键范围已明确；遗留风险为旧 `sql/schema` 与运行时代码不一致，需要后续由后端/架构确认正式 DDL 基线。
