# 在线投注多租户 SAAS 平台 - 文档索引

**项目**: 在线投注多租户 SAAS 运营平台  
**创建日期**: 2026-08-14

---

## 当前 MVP v4 执行说明

本目录早期文档包含长期规划内容，包括 345 人天计划、网关、微服务、支付、游戏、资金、客服和 `foxden_business` 等范围。这些内容当前仅作长期参考，不作为 MVP v4 默认执行或验收依据。

当前 MVP v4 以 [CURRENT_SCOPE.md](./CURRENT_SCOPE.md) 为准：默认只包含 `postgres`、`redis`、`minio`、`admin`、`admin-web`、`h5-web`，只使用 `foxden_platform`，不引入 `gateway/user/fund/game/rabbitmq`，不创建 `foxden_business` 或 `plt_tenant`。

生产配置方案见 [PROD_DEPLOY.md](./PROD_DEPLOY.md)，仅提供配置交付物和操作指引，不实际部署。

---

## 📁 文档目录

| 文档 | 说明 | 状态 |
|------|------|------|
| [CURRENT_SCOPE.md](./CURRENT_SCOPE.md) | MVP v4 当前执行范围，旧长期规划参考边界 | ✅ 当前基准 |
| [PROD_DEPLOY.md](./PROD_DEPLOY.md) | 生产 Compose、Nginx、TLS、备份、回滚、密钥管理方案 | ✅ 已补齐 |
| [DEV_PLAN.md](./DEV_PLAN.md) | 开发计划 - 里程碑、每周任务、开发指南 | ✅ 已生成 |
| [PROJECT_PLAN_CONFIRMED.md](./PROJECT_PLAN_CONFIRMED.md) | 项目方案（已确认版） | ✅ 已确认 |
| [TASKS_CONFIRMED.md](./TASKS_CONFIRMED.md) | 任务拆分（已确认版）- 229人天 | ✅ 已确认 |
| [TECH_ARCHITECTURE.md](./TECH_ARCHITECTURE.md) | 技术架构设计 | ✅ 已设计 |
| [MULTI_TENANT_DESIGN.md](./MULTI_TENANT_DESIGN.md) | 多租户数据隔离方案 | ✅ 方案设计 |
| [CONFIRMATIONS.md](./CONFIRMATIONS.md) | 待确认事项清单 | ✅ 已填写 |

---

## 🚀 快速开始

### 1. 检查环境

```bash
java -version    # 需要 JDK 21
node -v          # 需要 Node.js 20+
docker -v        # 需要 Docker
```

### 2. 启动基础服务

```bash
cd docker
docker-compose up -d postgres redis minio
```

### 3. 验证服务

```bash
docker ps  # 确认服务运行中
```

---

## 📖 文档说明

### 1. PROJECT_PLAN.md（项目方案）

**内容**:
- 项目背景与目标
- 功能模块规划（平台方、租户方、终端）
- 技术架构图
- 人员配置建议
- 开发阶段划分
- 风险与对策

**用途**: 项目启动前的整体规划文档

### 2. TASKS.md（任务拆分）

**内容**:
- 18 个详细任务分解
- 每个任务的输入/输出/验收标准
- 任务依赖关系图
- 工时估算（总计 345 人天）
- 验收检查清单

**用途**: 开发团队执行指南

### 3. CONFIRMATIONS.md（待确认事项）

**内容**:
- 技术决策（租户隔离、游戏来源、支付渠道等）
- 业务优先级
- 运营配置（市场、语言、货币）
- 部署要求
- 团队信息
- 风险与约束

**用途**: 需要你和团队确认的关键问题

---

## 🚀 下一步行动

1. **填写 CONFIRMATIONS.md**
   - 确认技术选型
   - 确定业务优先级
   - 提供团队信息

2. **基于确认内容**
   - 完善技术架构设计
   - 调整开发计划
   - 开始项目初始化

---

## 📝 版本历史

| 版本 | 日期 | 说明 | 作者 |
|------|------|------|------|
| 1.0 | 2026-08-14 | 初始版本 | AI Assistant |
