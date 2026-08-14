# 在线投注多租户 SAAS 平台 - 技术架构设计

**版本**: v1.0  
**日期**: 2026-08-14  
**状态**: 设计中

---

## 一、技术架构总览

### 1.1 整体架构图

```mermaid
graph TB
    subgraph 前端层["前端层 (Vue 3 + Vite + TypeScript)"]
        PC[管理后台 PC端]
        H5[用户端 H5]
        AGENT[代理端]
        CS[客服端]
    end
    
    subgraph 网关层["API 网关 (Spring Cloud Gateway)"]
        GW[路由转发]
        AUTH[认证鉴权]
        RATE[限流熔断]
        TENANT[多租户识别]
    end
    
    subgraph 服务层["微服务层 (Spring Boot 3 + Kotlin)"]
        ADMIN[平台管理服务]
        USER[用户服务]
        FUND[资金服务]
        GAME[游戏服务]
        AGENT[代理服务]
        CS[客服服务]
        REPORT[报表服务]
        RISK[风控服务]
    end
    
    subgraph 数据层["数据层"]
        PG[(PostgreSQL<br/>主库)]
        REDIS[(Redis<br/>缓存/会话)]
        MINIO[(MinIO<br/>文件存储)]
    end
    
    subgraph 外部服务["第三方服务"]
        PAY[支付通道]
        GAME_PLAT[游戏平台]
        SMS[短信服务]
        MAIL[邮件服务]
    end
    
    PC --> GW
    H5 --> GW
    AGENT --> GW
    CS --> GW
    
    GW --> AUTH
    AUTH --> TENANT
    TENANT --> ADMIN
    TENANT --> USER
    TENANT --> FUND
    TENANT --> GAME
    TENANT --> AGENT
    TENANT --> CS
    
    ADMIN --> PG
    USER --> PG
    FUND --> PG
    GAME --> PG
    AGENT --> PG
    CS --> PG
    
    USER --> REDIS
    FUND --> REDIS
    ADMIN --> REDIS
    
    ADMIN --> MINIO
    USER --> MINIO
    CS --> MINIO
    
    FUND --> PAY
    GAME --> GAME_PLAT
    USER --> SMS
    USER --> MAIL
```

### 1.2 技术栈清单

| 层级 | 技术 | 版本 | 用途 |
|------|------|------|------|
| **后端语言** | Kotlin | 2.3.0 | 主开发语言 |
| **后端框架** | Spring Boot | 3.5.x | 应用框架 |
| **微服务** | Spring Cloud | 2024.x | 服务治理 |
| **ORM** | Jimmer | 0.10.x | 数据库访问 |
| **数据库** | PostgreSQL | 16.x | 主数据库 |
| **缓存** | Redis + Redisson | 7.x | 缓存/分布式锁 |
| **消息队列** | RabbitMQ | 3.13.x | 异步消息 |
| **安全框架** | Sa-Token | 1.44.x | 认证鉴权 |
| **文件存储** | MinIO | RELEASE.x | 对象存储 |
| **前端框架** | Vue 3 | 3.5+ | 前端框架 |
| **前端构建** | Vite | 7.x | 构建工具 |
| **前端 UI** | PrimeVue | 4.5+ | UI 组件库 |
| **状态管理** | Pinia | 3.x | 状态管理 |
| **国际化** | vue-i18n | 10.x | 多语言 |
| **JDK** | Java | 21 | 运行时 |
| **容器** | Docker | 27.x | 容器化 |

---

## 二、项目结构设计

### 2.1 整体目录结构

```
foxden-saas/
├── docs/                          # 项目文档
├── scripts/                       # 运维脚本
│   ├── init-db.sql               # 数据库初始化脚本
│   ├── init-tenant.sql           # 租户初始化脚本
│   └── deploy.sh                 # 部署脚本
├── docker/                        # Docker 配置
│   ├── docker-compose.yml
│   ├── postgres/
│   ├── redis/
│   └── minio/
├── foxden-gateway/                # API 网关
├── foxden-admin/                  # 平台管理服务
├── foxden-user/                   # 用户服务
├── foxden-fund/                  # 资金服务
├── foxden-game/                  # 游戏服务
├── foxden-agent/                 # 代理服务
├── foxden-cs/                    # 客服服务
├── foxden-report/                # 报表服务
├── foxden-risk/                  # 风控服务
├── foxden-common/                # 公共模块
│   ├── common-core/              # 核心公共代码
│   ├── common-redis/            # Redis 封装
│   ├── common-job/              # 定时任务
│   └── common-pay/              # 支付封装
├── foxden-web/                   # 前端 - 管理后台
├── foxden-h5/                    # 前端 - 用户H5
├── foxden-agent-web/             # 前端 - 代理端
├── foxden-cs-web/                # 前端 - 客服端
└── README.md
```

### 2.2 服务模块职责

| 服务 | 职责 | 端口 | 数据库 |
|------|------|------|--------|
| foxden-gateway | 路由、鉴权、限流、多租户 | 8080 | - |
| foxden-admin | 租户管理、套餐、模板 | 8081 | platform + business |
| foxden-user | 用户注册、登录、认证 | 8082 | business |
| foxden-fund | 账户、充值、提现 | 8083 | business + tenant_funds |
| foxden-game | 游戏配置、投注 | 8084 | business + tenant_bets |
| foxden-agent | 代理、佣金 | 8085 | business |
| foxden-cs | 工单、客服 | 8086 | business |
| foxden-report | 报表统计 | 8087 | business (只读) |
| foxden-risk | 风控规则 | 8088 | business |

---

## 三、多租户架构设计

### 3.1 租户识别流程

```mermaid
sequenceDiagram
    participant Client as 客户端
    participant Gateway as 网关
    participant Service as 业务服务
    
    Client->>Gateway: 请求 (Header: X-Tenant-Code)
    Gateway->>Gateway: 解析租户标识
    Note over Gateway: 优先级:<br/>1. Header: X-Tenant-Code<br/>2. SubDomain<br/>3. Token
    Gateway->>Gateway: 设置 TenantContext
    Gateway->>Service: 转发请求
    Service->>Service: 业务处理 (自动过滤 tenant_id)
    Service->>Client: 响应
```

### 3.2 租户识别策略

| 优先级 | 方式 | 示例 | 说明 |
|--------|------|------|------|
| 1 | Header | X-Tenant-Code: bet888 | API 调用时指定 |
| 2 | 子域名 | bet888.foxden.com | 前端自动携带 |
| 3 | Token | JWT 包含 tenant_id | 登录后携带 |

### 3.3 数据隔离实现

```kotlin
// 1. 租户上下文
object TenantContext {
    private val threadLocal = ThreadLocal<TenantInfo>()
    
    fun current(): TenantInfo? = threadLocal.get()
    fun set(info: TenantInfo) { threadLocal.set(info) }
    fun clear() { threadLocal.remove() }
}

// 2. 自动注入 tenant_id
@Aspect
@Component
class TenantAutoFillAspect {
    
    @Before("execution(* org.babyb.*.repository.*.insert(..))")
    fun autoFillTenantId(joinPoint: JoinPoint) {
        val entity = joinPoint.args.firstOrNull()
        if (entity is TenantAware) {
            val current = TenantContext.current()
            if (entity.tenantId == null && current != null) {
                entity.tenantId = current.tenantId
            }
        }
    }
}

// 3. 自动过滤查询
@Configuration
class JimmerConfig {
    
    @Bean
    fun dataLoader(): KDataLoader {
        return newDataLoader("default") {
            // 自动添加 tenant_id 条件
            whenEntityType(Member::class) {
                filter { 
                    val tenant = TenantContext.current()
                    if (tenant != null) {
                        where(table.tenantId.eq(tenant.tenantId))
                    }
                }
            }
        }
    }
}
```

---

## 四、API 设计

### 4.1 API 规范

| 规范 | 说明 |
|------|------|
| **协议** | HTTPS |
| **格式** | JSON |
| **编码** | UTF-8 |
| **认证** | Bearer Token (JWT) |
| **版本** | URL: /api/v1/ |

### 4.2 请求格式

```http
POST /api/v1/member/register
Content-Type: application/json
X-Tenant-Code: bet888
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...

{
  "username": "test001",
  "password": "EncryptedPwd",
  "inviteCode": "AGENT123",
  "captchaToken": "xxx"
}
```

### 4.3 响应格式

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "memberId": 10001,
    "username": "test001",
    "token": "xxx"
  },
  "timestamp": 1723632000000
}
```

### 4.4 核心 API 列表

#### 平台管理 API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/admin/tenant | 创建租户 |
| GET | /api/v1/admin/tenant/list | 租户列表 |
| GET | /api/v1/admin/tenant/{id} | 租户详情 |
| PUT | /api/v1/admin/tenant/{id} | 更新租户 |
| POST | /api/v1/admin/tenant/{id}/package | 分配套餐 |
| POST | /api/v1/admin/package | 创建套餐 |
| GET | /api/v1/admin/package/list | 套餐列表 |

#### 用户 API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/member/register | 用户注册 |
| POST | /api/v1/member/login | 用户登录 |
| POST | /api/v1/member/logout | 退出登录 |
| GET | /api/v1/member/profile | 个人信息 |
| PUT | /api/v1/member/profile | 更新信息 |
| POST | /api/v1/member/password/reset | 重置密码 |

#### 资金 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/account/balance | 查询余额 |
| POST | /api/v1/deposit/create | 创建充值订单 |
| GET | /api/v1/deposit/callback/{id} | 充值回调 |
| POST | /api/v1/withdraw/apply | 申请提现 |
| GET | /api/v1/withdraw/list | 提现记录 |
| GET | /api/v1/account/log | 账变记录 |

#### 游戏 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/game/categories | 游戏分类 |
| GET | /api/v1/game/list | 游戏列表 |
| POST | /api/v1/game/launch | 启动游戏 |
| POST | /api/v1/game/bet | 下注 |
| GET | /api/v1/game/record | 投注记录 |

#### 代理 API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/agent/register | 注册代理 |
| GET | /api/v1/agent/team | 团队列表 |
| GET | /api/v1/agent/commission | 佣金明细 |
| POST | /api/v1/agent/withdraw | 佣金提现 |
| GET | /api/v1/agent/link | 邀请链接 |

---

## 五、数据库设计

### 5.1 数据库列表

| 数据库 | 用途 | 字符集 |
|--------|------|--------|
| foxden_platform | 平台配置 | UTF8 |
| foxden_business | 租户业务 | UTF8 |
| foxden_tenant_{code}_funds | 租户资金 | UTF8 |
| foxden_tenant_{code}_bets | 租户投注 | UTF8 |

### 5.2 核心表结构

#### 平台库 (foxden_platform)

```sql
-- 租户主表
CREATE TABLE plt_tenant (
    id              BIGSERIAL PRIMARY KEY,
    tenant_code     VARCHAR(32) UNIQUE NOT NULL,
    tenant_name     VARCHAR(128) NOT NULL,
    status          SMALLINT DEFAULT 1,          -- 1:正常 2:暂停 3:终止
    package_id      BIGINT,
    expires_at      TIMESTAMP,
    config          JSONB DEFAULT '{}',           -- 租户配置
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- 套餐表
CREATE TABLE plt_package (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(64) NOT NULL,
    max_users       INTEGER DEFAULT 0,
    max_storage     BIGINT DEFAULT 0,
    features        JSONB DEFAULT '{}',           -- 功能开关
    price_monthly   DECIMAL(12,2) DEFAULT 0,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- 模板表
CREATE TABLE plt_template (
    id              BIGSERIAL PRIMARY KEY,
    template_type   VARCHAR(32) NOT NULL,       -- game/ui/config
    name            VARCHAR(64) NOT NULL,
    config          JSONB NOT NULL,
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- 平台配置表
CREATE TABLE plt_config (
    id              BIGSERIAL PRIMARY KEY,
    config_key      VARCHAR(64) UNIQUE NOT NULL,
    config_value    TEXT,
    description     VARCHAR(256),
    updated_at      TIMESTAMP DEFAULT NOW()
);
```

#### 业务库 (foxden_business)

```sql
-- 会员表
CREATE TABLE biz_member (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL,
    username        VARCHAR(64) NOT NULL,
    password        VARCHAR(128) NOT NULL,
    nickname        VARCHAR(64),
    phone           VARCHAR(32),
    email           VARCHAR(128),
    vip_level       SMALLINT DEFAULT 0,
    agent_id        BIGINT,                        -- 推荐人
    status          SMALLINT DEFAULT 1,            -- 1:正常 2:禁用 3:黑名单
    last_login_at   TIMESTAMP,
    last_login_ip   VARCHAR(64),
    created_at      TIMESTAMP DEFAULT NOW(),
    UNIQUE(tenant_id, username)
);

-- 代理关系表
CREATE TABLE biz_agent (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL,
    member_id       BIGINT NOT NULL UNIQUE,
    level           SMALLINT DEFAULT 1,
    commission_rate DECIMAL(5,4) DEFAULT 0,
    status          SMALLINT DEFAULT 1,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- 游戏配置表
CREATE TABLE biz_game (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL,
    game_code       VARCHAR(64) NOT NULL,
    game_name       VARCHAR(128),
    category        VARCHAR(32),                   -- slot/live/lottery/hashbet
    provider        VARCHAR(64),                   -- 第三方供应商
    odds_config     JSONB,
    min_bet         DECIMAL(12,2) DEFAULT 0,
    max_bet         DECIMAL(12,2) DEFAULT 0,
    status          SMALLINT DEFAULT 1,
    sort_order      INTEGER DEFAULT 0,
    created_at      TIMESTAMP DEFAULT NOW(),
    UNIQUE(tenant_id, game_code)
);

-- 工单表
CREATE TABLE biz_ticket (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL,
    member_id       BIGINT NOT NULL,
    title           VARCHAR(256) NOT NULL,
    content         TEXT NOT NULL,
    category        VARCHAR(32),                   -- deposit/withdraw/game/other
    status          SMALLINT DEFAULT 0,            -- 0:待处理 1:处理中 2:已解决 3:已关闭
    priority        SMALLINT DEFAULT 1,            -- 1:低 2:中 3:高 4:紧急
    assigned_to     BIGINT,                        -- 客服ID
    reply_count     INTEGER DEFAULT 0,
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- 支付通道配置表
CREATE TABLE biz_payment_channel (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL,
    channel_type    VARCHAR(32) NOT NULL,         -- bank/alipay/wechat/usdt_trc20/usdt_erc20
    channel_name    VARCHAR(64),
    merchant_id     VARCHAR(128),
    app_id          VARCHAR(128),
    api_key         VARCHAR(256),                  -- 加密存储
    status          SMALLINT DEFAULT 1,
    fee_rate        DECIMAL(5,4) DEFAULT 0,       -- 手续费率
    created_at      TIMESTAMP DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_biz_member_tenant ON biz_member(tenant_id);
CREATE INDEX idx_biz_member_agent ON biz_member(agent_id);
CREATE INDEX idx_biz_agent_tenant ON biz_agent(tenant_id);
CREATE INDEX idx_biz_game_tenant ON biz_game(tenant_id);
CREATE INDEX idx_biz_ticket_tenant ON biz_ticket(tenant_id);
CREATE INDEX idx_biz_ticket_member ON biz_ticket(member_id);
CREATE INDEX idx_biz_payment_tenant ON biz_payment_channel(tenant_id);
```

---

## 六、安全设计

### 6.1 认证鉴权

```kotlin
// JWT Token 结构
data class JwtPayload(
    val sub: Long,          // 用户ID
    val tenantId: Long,     // 租户ID
    val role: String,        // 角色
    val exp: Long,          // 过期时间
    val iat: Long           // 签发时间
)

// 权限角色
enum class Role {
    PLATFORM_ADMIN,    // 平台管理员
    TENANT_ADMIN,     // 租户管理员
    AGENT,            // 代理
    MEMBER,           // 会员
    CS_STAFF          // 客服
}
```

### 6.2 数据加密

| 数据 | 加密方式 | 密钥管理 |
|------|----------|----------|
| 密码 | BCrypt | - |
| 手机号 | AES-256 | 租户密钥 |
| 银行卡 | AES-256 | 平台密钥 |
| API Key | AES-256 | 单独存储 |
| 钱包私钥 | AES-256 | HSM/KMS |

### 6.3 风控策略

```yaml
risk:
  login:
    max_fail_count: 5        # 最多失败次数
    lock_duration: 30m      # 锁定时长
    require_captcha: true   # 失败后要求验证码
  
  deposit:
    min_amount: 10          # 最小充值
    max_amount: 100000      # 最大单笔
    daily_limit: 500000    # 每日限额
    require_verify: true    # 大额验证
  
  withdraw:
    min_amount: 100
    max_amount: 50000
    daily_limit: 100000
    require_review: true    # 需审核
```

---

## 七、部署架构

### 7.1 Docker Compose 配置

```yaml
# docker-compose.yml 概要
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_MULTIPLE_DATABASES: foxden_platform,foxden_business
    volumes:
      - ./data/postgres:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
  
  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
  
  gateway:
    build: ./foxden-gateway
    ports:
      - "8080:8080"
  
  admin:
    build: ./foxden-admin
    depends_on:
      - postgres
      - redis
  
  # ... 其他服务
```

### 7.2 环境矩阵

| 环境 | 用途 | 数据库 | 配置 |
|------|------|--------|------|
| dev | 开发 | 本地 Docker | debug |
| test | 测试 | 测试服务器 | test |
| staging | 预发布 | 预发布服务器 | staging |
| prod | 生产 | 生产集群 | prod |

---

## 八、监控与日志

### 8.1 监控指标

| 类别 | 指标 | 说明 |
|------|------|------|
| 基础设施 | CPU/内存/磁盘 | 基础监控 |
| 应用 | QPS/响应时间 | 接口性能 |
| 数据库 | 连接数/慢查询 | 数据库健康 |
| 业务 | 注册量/充值量/投注量 | 业务指标 |

### 8.2 日志规范

```java
// 日志格式
{
  "time": "2026-08-14T12:00:00Z",
  "level": "INFO",
  "traceId": "abc123",
  "tenantId": 1,
  "userId": 10001,
  "action": "MEMBER_REGISTER",
  "message": "User registered successfully",
  "data": {}
}
```

---

## 九、后续工作

- [ ] 服务代码实现
- [ ] 前端界面开发
- [ ] 支付通道对接
- [ ] 游戏平台对接
- [ ] 测试用例编写
- [ ] 部署文档完善
