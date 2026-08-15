# 多租户数据隔离方案

**版本**: v1.0  
**日期**: 2026-08-14  
**状态**: 方案设计

---

## 一、方案概述

采用**混合隔离策略**，根据数据类型选择最适合的隔离方式：

| 数据类型 | 隔离策略 | 理由 |
|----------|----------|------|
| 平台配置 | 共享库 | 所有租户共用，无需隔离 |
| 租户基础信息 | 共享库 + tenant_id | 低敏感，中等查询频率 |
| 租户业务数据 | 共享库 + tenant_id | 通过 ORM 自动过滤 |
| 资金/账务数据 | **分库** | 高敏感，高安全要求 |
| 游戏记录 | **分库** | 高频写入，需要性能优化 |
| 用户敏感信息 | 租户级别加密 | 最高安全级别 |

---

## 二、数据分层架构

```mermaid
graph TB
    subgraph 平台层["平台层 (Platform DB)"]
        P1[平台配置表]
        P2[租户主表]
        P3[套餐配置表]
        P4[模板表]
    end
    
    subgraph 租户业务层["租户业务层 (Shared + tenant_id)"]
        B1[会员基础信息]
        B2[代理关系]
        B3[游戏配置]
        B4[支付配置]
        B5[工单/客服]
    end
    
    subgraph 敏感数据层["敏感数据层 (Per-Tenant DB)"]
        S1[资金账户]
        S2[账变记录]
        S3[充值提现记录]
        S4[投注记录]
        S5[游戏结果]
    end
    
    subgraph 加密层["加密层"]
        E1[用户证件信息]
        E2[银行卡信息]
        E3[钱包私钥]
    end
    
    P1 --> B1
    P2 --> B1
    B1 --> S1
    B1 --> E1
    B3 --> S4
    B4 --> S3
```

---

## 三、数据库设计方案

### 3.1 平台库 (foxden_platform)

存放平台级配置和租户元数据：

```sql
-- 租户主表
CREATE TABLE plt_tenant (
    id              BIGSERIAL PRIMARY KEY,
    tenant_code     VARCHAR(32) UNIQUE NOT NULL,  -- 租户唯一标识
    tenant_name     VARCHAR(128) NOT NULL,
    db_name         VARCHAR(64),                   -- 敏感库名（分库时使用）
    status          SMALLINT DEFAULT 1,
    package_id      BIGINT,                        -- 套餐ID
    expires_at      TIMESTAMP,                     -- 到期时间
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- 套餐表
CREATE TABLE plt_package (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(64),
    max_users       INTEGER,                       -- 最大用户数
    max_storage     BIGINT,                        -- 存储限制
    features        JSONB,                         -- 功能开关
    price           DECIMAL(12,2)
);

-- 模板表
CREATE TABLE plt_template (
    id              BIGSERIAL PRIMARY KEY,
    template_type   VARCHAR(32),                   -- game/ui/config
    name            VARCHAR(64),
    config          JSONB,
    is_active       BOOLEAN DEFAULT true
);
```

### 3.2 业务库 (foxden_business)

存放租户共享的业务数据（通过 tenant_id 隔离）：

```sql
-- 会员基础表（不包含敏感信息）
CREATE TABLE biz_member (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL REFERENCES plt_tenant(id),
    username        VARCHAR(64),
    nickname        VARCHAR(64),
    phone           VARCHAR(32),                   -- 可加密
    email           VARCHAR(128),
    vip_level       SMALLINT DEFAULT 0,
    agent_id        BIGINT,                        -- 推荐人/代理
    status          SMALLINT DEFAULT 1,
    last_login_at   TIMESTAMP,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- 代理关系表
CREATE TABLE biz_agent_relation (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL,
    member_id       BIGINT NOT NULL,
    parent_id       BIGINT,                        -- 上级代理
    level           SMALLINT DEFAULT 1,             -- 代理层级
    commission_rate  DECIMAL(5,4),                 -- 佣金比例
    created_at      TIMESTAMP DEFAULT NOW()
);

-- 游戏配置表
CREATE TABLE biz_game_config (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL,
    game_code       VARCHAR(64),
    game_name       VARCHAR(128),
    odds            JSONB,                        -- 赔率配置
    min_bet         DECIMAL(12,2),
    max_bet         DECIMAL(12,2),
    status          SMALLINT DEFAULT 1
);

-- 工单表
CREATE TABLE biz_ticket (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       BIGINT NOT NULL,
    member_id       BIGINT NOT NULL,
    title           VARCHAR(256),
    content         TEXT,
    status          SMALLINT DEFAULT 0,
    priority        SMALLINT DEFAULT 1,
    assigned_to     BIGINT,                        -- 客服ID
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- 创建索引（ tenant_id 必须有索引）
CREATE INDEX idx_biz_member_tenant ON biz_member(tenant_id);
CREATE INDEX idx_biz_agent_tenant ON biz_agent_relation(tenant_id);
CREATE INDEX idx_biz_game_tenant ON biz_game_config(tenant_id);
CREATE INDEX idx_biz_ticket_tenant ON biz_ticket(tenant_id);
```

### 3.3 敏感数据分库策略

对于资金和投注等敏感数据，按租户分库：

```sql
-- 租户敏感库命名规则: foxden_tenant_{tenant_code}
-- 例如: foxden_tenant_bet888, foxden_tenant_crypto123

CREATE TABLE tenant_{code}_funds (
    id              BIGSERIAL PRIMARY KEY,
    member_id       BIGINT NOT NULL,
    balance         DECIMAL(16,2) DEFAULT 0,
    frozen_balance  DECIMAL(16,2) DEFAULT 0,
    wallet_address  VARCHAR(128),                  -- 加密存储
    updated_at      TIMESTAMP DEFAULT NOW()
);

CREATE TABLE tenant_{code}_account_log (
    id              BIGSERIAL PRIMARY KEY,
    member_id       BIGINT NOT NULL,
    type            SMALLINT,                     -- 1:充值 2:提现 3:投注 4:中奖 5:佣金
    amount          DECIMAL(16,2),
    balance_before  DECIMAL(16,2),
    balance_after   DECIMAL(16,2),
    ref_id          VARCHAR(64),                  -- 关联业务ID
    created_at      TIMESTAMP DEFAULT NOW()
);

CREATE TABLE tenant_{code}_bet_record (
    id              BIGSERIAL PRIMARY KEY,
    member_id       BIGINT NOT NULL,
    game_code       VARCHAR(64),
    bet_amount      DECIMAL(16,2),
    odds            DECIMAL(8,4),
    win_amount      DECIMAL(16,2),
    result          SMALLINT,                     -- 0:待定 1:赢 2:输
    bet_time        TIMESTAMP DEFAULT NOW(),
    settle_time     TIMESTAMP
);
```

---

## 四、技术实现

### 4.1 多数据源配置

```kotlin
// 1. 平台数据源（主库）
@Bean
@ConfigurationProperties(prefix = "spring.datasource.platform")
fun platformDataSource(): HikariDataSource { ... }

// 2. 业务数据源（主库）
@Bean
@ConfigurationProperties(prefix = "spring.datasource.business")
fun businessDataSource(): HikariDataSource { ... }

// 3. 租户敏感数据源（动态获取）
@Component
class TenantDataSourceManager {
    
    private val dataSourceCache = ConcurrentHashMap<Long, DataSource>()
    
    fun getTenantDataSource(tenantId: Long): DataSource {
        return dataSourceCache.getOrPut(tenantId) {
            createTenantDataSource(tenantId)
        }
    }
    
    private fun createTenantDataSource(tenantId: Long): DataSource {
        val tenant = tenantService.getById(tenantId)
        return HikariDataSource().apply {
            jdbcUrl = "jdbc:postgresql://${config.host}/${tenant.dbName}"
            username = config.username
            password = config.password
        }
    }
}
```

### 4.2 多数据源事务管理

```kotlin
// 跨库事务处理
@Service
class CrossDatabaseTransactionManager {
    
    @Transactional(transactionManager = ["platformTransactionManager"])
    fun platformTransaction(block: () -> Unit) { ... }
    
    @Transactional(transactionManager = ["businessTransactionManager"])
    fun businessTransaction(block: () -> Unit) { ... }
    
    @Transactional(transactionManager = ["tenantTransactionManager"])
    fun tenantTransaction(tenantId: Long, block: () -> Unit) { ... }
}
```

### 4.3 数据访问层设计

```kotlin
// 租户敏感数据访问
@Service
class TenantFundService(
    private val tenantDataSourceManager: TenantDataSourceManager
) {
    
    fun getBalance(tenantId: Long, memberId: Long): BigDecimal {
        val ds = tenantDataSourceManager.getTenantDataSource(tenantId)
        val jimmer = createJimmerForTenant(ds)
        
        return jimmer.createQuery(entity::class) {
            where(entity.memberId.eq(memberId))
            select(entity.balance)
        }.fetchOne()
    }
    
    fun recordAccountLog(tenantId: Long, log: AccountLog) {
        val ds = tenantDataSourceManager.getTenantDataSource(tenantId)
        val jimmer = createJimmerForTenant(ds)
        
        jimmer.insert(entity::class, log)
    }
}
```

---

## 五、安全策略

### 5.1 数据加密

| 数据类型 | 加密方式 | 说明 |
|----------|----------|------|
| 用户手机号 | AES-256 | 可逆加密，业务需要展示 |
| 用户证件 | RSA + AES | 非必要不解密 |
| 银行卡信息 | AES-256 | 单独密钥管理 |
| 钱包私钥 | AES-256 | 分离存储 |
| 密码 | BCrypt | 单向哈希 |

```kotlin
// 加密工具类
object CryptoUtil {
    
    fun encrypt(plaintext: String, tenantId: Long): String {
        val key = getTenantKey(tenantId)  // 租户独立密钥
        return AES.encrypt(plaintext, key)
    }
    
    fun decrypt(ciphertext: String, tenantId: Long): String {
        val key = getTenantKey(tenantId)
        return AES.decrypt(ciphertext, key)
    }
}
```

### 5.2 审计日志

```kotlin
// 所有敏感操作记录审计日志
@Aspect
@Component
class AuditAspect {
    
    @Around("@annotation(audited)")
    fun audit(joinPoint: ProceedingJoinPoint, audited: Audited): Any {
        val context = TenantContext.current()
        
        // 记录操作
        auditLogService.log(
            tenantId = context.tenantId,
            userId = context.userId,
            action = audited.action(),
            entity = joinPoint.args.firstOrNull(),
            timestamp = Instant.now()
        )
        
        return joinPoint.proceed()
    }
}
```

### 5.3 租户数据隔离校验

```kotlin
// AOP 校验数据归属
@Aspect
@Component
class TenantIsolationAspect {
    
    @Around("@annotation(requireTenantAccess)")
    fun validateAccess(joinPoint: ProceedingJoinPoint): Any {
        val entity = joinPoint.args.firstOrNull()
        
        // 自动校验实体所属租户
        if (entity is TenantAware) {
            val currentTenant = TenantContext.currentTenantId()
            if (entity.tenantId != currentTenant) {
                throw TenantAccessDeniedException()
            }
        }
        
        return joinPoint.proceed()
    }
}
```

---

## 六、运维管理

### 6.1 租户库初始化

```bash
# 租户开通时执行
./scripts/init_tenant_db.sh {tenant_code}

# 创建租户专属库
PGPASSWORD=xxx psql -h localhost -U postgres -c "
    CREATE DATABASE foxden_tenant_{code};
"

# 初始化表结构
PGPASSWORD=xxx psql -h localhost -d foxden_tenant_{code} -f sql/tenant_funds.sql
PGPASSWORD=xxx psql -h localhost -d foxden_tenant_{code} -f sql/tenant_bets.sql
```

### 6.2 备份策略

| 数据类型 | 备份频率 | 保留时间 |
|----------|----------|----------|
| 平台库 | 每日 | 90天 |
| 业务库 | 每日 | 90天 |
| 租户敏感库 | 每小时增量 | 30天 |
| 审计日志 | 实时同步 | 永久 |

### 6.3 监控指标

```yaml
monitoring:
  metrics:
    - name: tenant_db_connections
      description: 租户库连接数
    - name: tenant_active_count
      description: 活跃租户数
    - name: cross_db_transaction_count
      description: 跨库事务数
    - name: data_isolation_violations
      description: 隔离违规次数（应为0）
```

---

## 七、方案对比

| 维度 | 纯共享库 | 纯分库 | 混合方案（推荐） |
|------|----------|--------|------------------|
| **数据安全** | ⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **运维复杂度** | ⭐⭐⭐⭐⭐ | ⭐ | ⭐⭐⭐ |
| **扩展性** | ⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **成本** | 低 | 高 | 中 |
| **查询性能** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **审计难度** | ⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |

---

## 八、迁移策略

### 阶段 1：基础设施
- [ ] 实现动态多数据源
- [ ] 改造 Jimmer 支持多数据源

### 阶段 2：数据迁移
- [ ] 设计敏感数据分库结构
- [ ] 编写迁移脚本
- [ ] 灰度迁移测试

### 阶段 3：业务切换
- [ ] 新租户使用分库
- [ ] 老租户逐步迁移
- [ ] 全量切换完成

---

## 九、风险与对策

| 风险 | 影响 | 概率 | 对策 |
|------|------|------|------|
| 跨库事务一致性 | 高 | 中 | 使用分布式事务框架（如 Seata） |
| 租户库连接池耗尽 | 中 | 低 | 动态连接池 + 监控告警 |
| 迁移数据丢失 | 高 | 低 | 充分测试 + 回滚方案 |
| 查询性能下降（JOIN） | 中 | 低 | 避免跨库 JOIN，使用 API 聚合 |

---

## 十、结论

**推荐采用混合隔离方案**，理由：

1. ✅ 平衡了数据安全和运维成本
2. ✅ 敏感数据（资金/投注）完全隔离
3. ✅ 业务数据通过 ORM 自动过滤，开发友好
4. ✅ 符合行业合规要求
5. ✅ 基于 FoxDen 现有架构扩展，改动可控
