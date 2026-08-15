# MVP v4 DBA W1 Design

## 整体架构

```mermaid
flowchart LR
    FE["Vue Admin"] --> API["foxden-app-admin"]
    API --> DB[("PostgreSQL foxden_platform")]
    API --> REDIS[("Redis")]
    DB --> SYS["system tables"]
    SYS --> TENANT["sys_tenant / sys_tenant_package"]
    SYS --> AUTH["sys_client / sys_user / sys_role"]
    AUTH --> PERM["sys_role_menu / sys_user_role"]
```

## 分层设计

- Docker 层：PostgreSQL 容器创建 `foxden_platform`，执行 `docker/postgres/init` 脚本。
- Schema 层：创建系统、租户、认证、权限、日志、配置核心表。
- Seed 层：写入平台管理员、demo 租户、demo 管理员、基础版套餐、MVP 菜单权限。
- 索引层：为租户识别、登录、权限 JOIN 和租户列表过滤建立索引/唯一约束。

## 模块依赖

```mermaid
flowchart TD
    Client["sys_client"] --> Login["/auth/login"]
    Tenant["sys_tenant"] --> Login
    Package["sys_tenant_package"] --> Tenant
    User["sys_user"] --> Login
    UserRole["sys_user_role"] --> User
    Role["sys_role"] --> UserRole
    RoleMenu["sys_role_menu"] --> Role
    Menu["sys_menu"] --> RoleMenu
    Dept["sys_dept"] --> User
```

## 接口契约

- `sys_tenant.tenant_id` 唯一标识租户，`demo` 为演示租户。
- `sys_tenant.domain` 允许空字符串，域名唯一约束仅作用于非空有效域名。
- `sys_tenant.package_id` 引用 `sys_tenant_package.package_id`。
- 登录用户按 `(tenant_id, user_name)` 唯一。
- 角色权限通过 `sys_user_role -> sys_role -> sys_role_menu -> sys_menu` 解析。

## 数据流

```mermaid
sequenceDiagram
    participant Browser
    participant Admin as foxden-app-admin
    participant DB as foxden_platform
    Browser->>Admin: POST /auth/login clientId, tenantId, username
    Admin->>DB: query sys_client by client_id
    Admin->>DB: query sys_tenant by tenant_id
    Admin->>DB: query sys_user by user_name
    Admin->>DB: query sys_user_role/sys_role_menu
    Admin-->>Browser: token and clientId
```

## 异常处理

- 客户端不存在：登录前置失败。
- 租户不存在/停用/过期：登录失败。
- 用户不存在/停用/密码不匹配：登录失败。
- 权限关联缺失：登录可失败或返回空权限，需通过验证命令检查关联数据。
