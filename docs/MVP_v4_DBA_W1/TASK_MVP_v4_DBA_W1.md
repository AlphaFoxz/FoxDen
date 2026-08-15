# MVP v4 DBA W1 Tasks

## 任务依赖图

```mermaid
flowchart TD
    T1["审查现有 DDL"] --> T2["设计索引/唯一约束"]
    T2 --> T3["实现开发初始化 SQL"]
    T3 --> T4["调整开发数据库配置"]
    T4 --> T5["验证 SQL 和交付文档"]
```

## T1 审查现有 DDL

- 输入：`sql/schema/*.sql`、Kotlin 实体、服务硬编码 SQL。
- 输出：DDL 差异结论。
- 验收：识别主键、关联表、逻辑删除字段和索引缺口。

## T2 设计索引/唯一约束

- 输入：登录、租户列表、权限 JOIN 查询路径。
- 输出：`tenant_id`、`domain`、`package_id`、`status`、`expire_time`、用户/角色/菜单关联索引。
- 验收：无重复租户、无重复域名、登录和权限 JOIN 有索引。

## T3 实现开发初始化 SQL

- 输入：W1 决策、运行时代码契约。
- 输出：`docker/postgres/init/001_foxden_platform_mvp.sql`。
- 验收：只初始化 `foxden_platform`，不创建 `foxden_business` 或 `plt_tenant`。

## T4 调整开发数据库配置

- 输入：Docker Compose、`application-dev.yaml`。
- 输出：开发密码统一 `123456`，生产密码使用 `${POSTGRES_PASSWORD}`。
- 验收：容器和本地开发均默认连接 `foxden_platform`。

## T5 验证

- 输入：初始化 SQL 与配置文件。
- 输出：可执行验证命令和报告。
- 验收：SQL 静态解析通过，关键对象和种子数据可查询。
