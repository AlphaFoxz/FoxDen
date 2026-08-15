# MVP v4 API 测试矩阵

## 执行状态

- 当前状态：Prepared，未执行。
- 执行触发：后端、前端、DBA 报告完成后，由项目经理统一通知执行。
- 测试数据前缀：`mvp4_api_`
- 目标环境变量：
  - `API_BASE_URL`：后端 API 地址，待后端确认。
  - `ADMIN_WEB_URL`：总后台地址，待前端/DevOps 确认。
  - `TENANT_WEB_URL`：租户端地址，待前端/DevOps 确认。
  - `SAAS_BASE_DOMAIN`：租户解析回退域名，待后端确认。

## 测试数据

| 数据项 | 建议值 | 用途 |
|---|---|---|
| 平台管理员 | `admin` / `admin123` | 登录、后续管理接口鉴权 |
| 套餐名称 | `mvp4_api_basic_package` | 套餐 CRUD |
| 租户编码 | `mvp4demo` | tenantCode 命中与回退域名命中 |
| 租户企业名 | `mvp4_api_demo_company` | 租户 CRUD |
| 租户域名 | `mvp4demo.localhost` 或后端指定域名 | 完整域名命中 |
| 租户管理员 | `mvp4_api_tenant_admin` / 本地安全密码 | 租户管理员创建验证 |
| 停用租户 | `mvp4disabled` | 停用错误区分 |
| 过期租户 | `mvp4expired` | 过期错误区分 |

## P0 测试矩阵

| ID | 模块 | 用例 | 前置条件 | 步骤 | 预期结果 | 状态 |
|---|---|---|---|---|---|---|
| API-P0-001 | Docker | 全栈一键启动健康性 | 最终 Compose 文件已确认 | 执行 `docker compose up -d`，检查 PostgreSQL、Redis、MinIO、后端、总后台、租户端 | 所有核心服务健康或可访问；后端健康接口返回成功；前端 HTTP 200 | 待执行 |
| API-P0-002 | Auth | 平台管理员登录成功 | 数据库存在 `admin/admin123`；明确加密方式 | POST `/auth/login` | 返回成功响应和 token；token 可访问 `/system/user/getInfo` | 待执行 |
| API-P0-003 | Auth | 登录鉴权失败处理 | API 可访问 | 使用错误密码调用 `/auth/login` | 返回失败，不返回 token，不产生登录态 | 待执行 |
| API-P0-004 | Tenant Package | 创建套餐 | 已登录平台管理员 | POST `/system/tenant/package` | 返回成功；列表可查到套餐 | 待执行 |
| API-P0-005 | Tenant Package | 查询/修改/启停套餐 | 已创建套餐 | GET/PUT/PUT `/changeStatus` | 详情、修改结果、状态变化与请求一致 | 待执行 |
| API-P0-006 | Tenant | 创建租户并绑定套餐/域名 | 已创建套餐 | POST `/system/tenant` | 返回成功；列表和详情包含租户编码、域名、套餐 | 待执行 |
| API-P0-007 | Tenant | 启停租户 | 已创建租户 | PUT `/system/tenant/changeStatus` | 状态可从正常改停用、再恢复正常 | 待执行 |
| API-P0-008 | User | 创建租户管理员 | 已创建正常租户 | POST `/system/user` | 返回成功；用户列表/详情可查；租户归属正确 | 待执行 |
| API-P0-009 | Tenant Resolve | tenantCode 命中 | 正常租户存在 | 调用 `/auth/tenant/resolve`，传 `tenantCode=mvp4demo` | 返回目标租户，状态正常，包含可登录所需标识 | 待执行 |
| API-P0-010 | Tenant Resolve | 完整域名命中 | 租户配置完整域名 | 调用 `/auth/tenant/resolve`，传完整域名 | 返回目标租户；不受大小写/协议前缀干扰，按契约处理 | 待执行 |
| API-P0-011 | Tenant Resolve | base domain 回退命中 | 设置 `SAAS_BASE_DOMAIN` | 调用 `/auth/tenant/resolve`，host 为 `mvp4demo.${SAAS_BASE_DOMAIN}` | 回退到 `mvp4demo` 命中目标租户 | 待执行 |
| API-P0-012 | Tenant Resolve | 不存在租户错误区分 | 无该租户 | 调用 `/auth/tenant/resolve`，传不存在编码/域名 | 返回可区分的不存在错误，不返回租户信息 | 待执行 |
| API-P0-013 | Tenant Resolve | 停用租户错误区分 | 停用租户存在 | 调用 `/auth/tenant/resolve` 命中停用租户 | 返回可区分的停用错误，不允许继续登录 | 待执行 |
| API-P0-014 | Tenant Resolve | 过期租户错误区分 | 过期租户存在 | 调用 `/auth/tenant/resolve` 命中过期租户 | 返回可区分的过期错误，不允许继续登录 | 待执行 |
| API-P0-015 | Tenant UI | 租户端演示登录未启用提示 | `/tenant/demo/login` 可访问 | 打开页面并点击登录按钮 | 只显示未启用提示；不写入 token；不跳转真实登录成功页 | 待执行 |

## P1 测试矩阵

| ID | 模块 | 用例 | 前置条件 | 步骤 | 预期结果 | 状态 |
|---|---|---|---|---|---|---|
| API-P1-001 | Auth | `/auth/tenant/list` 返回租户列表 | 租户模式开启，存在租户 | GET `/auth/tenant/list` | 返回 `tenantEnabled=true` 和租户列表；按域名筛选逻辑符合契约 | 待执行 |
| API-P1-002 | Auth | 未认证访问管理接口 | 未携带 token | GET `/system/tenant/list` | 返回 401/未登录类错误，不能返回数据 | 待执行 |
| API-P1-003 | Tenant | 重复租户名称/编码 | 已存在同名租户 | POST `/system/tenant` 重复数据 | 返回业务失败，不产生重复记录 | 待执行 |
| API-P1-004 | Package | 重复套餐名称 | 已存在同名套餐 | POST `/system/tenant/package` 重复数据 | 返回业务失败，不产生重复记录 | 待执行 |
| API-P1-005 | Security | resolve 输入清理 | API 可访问 | 使用 SQL 注入/XSS 字符串作为 code/domain | 不返回 500，不泄露栈信息，不误命中租户 | 待执行 |
| API-P1-006 | Rate Limit | `/auth/tenant/list` 限流 | API 可访问 | 60 秒内同 IP 超过 20 次请求 | 达到限流阈值后返回限流错误 | 待执行 |
| API-P1-007 | Cleanup | 测试数据清理 | P0/P1 完成 | 删除用户、租户、套餐或回滚数据库 | 环境恢复，重复执行不会受污染 | 待执行 |

## 请求/响应样例

以下样例是逻辑契约样例。若后端启用 `ApiEncrypt`，实际请求体需使用前端一致加密方式或后端提供测试开关。

### 平台管理员登录

```http
POST {{API_BASE_URL}}/auth/login
Content-Type: application/json

{
  "clientId": "{{CLIENT_ID}}",
  "grantType": "password",
  "tenantId": "000000",
  "username": "admin",
  "password": "admin123",
  "code": "{{CAPTCHA_CODE}}",
  "uuid": "{{CAPTCHA_UUID}}"
}
```

预期响应：

```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "access_token": "<token>"
  }
}
```

### 创建套餐

```http
POST {{API_BASE_URL}}/system/tenant/package
Authorization: Bearer {{TOKEN}}
Content-Type: application/json

{
  "packageName": "mvp4_api_basic_package",
  "menuIds": "1,2,3",
  "menuCheckStrictly": true,
  "remark": "MVP v4 API test package"
}
```

预期响应：

```json
{
  "code": 200,
  "msg": "操作成功"
}
```

### 创建租户

```http
POST {{API_BASE_URL}}/system/tenant
Authorization: Bearer {{TOKEN}}
Content-Type: application/json

{
  "tenantId": "mvp4demo",
  "username": "mvp4_api_tenant_admin",
  "password": "{{TENANT_ADMIN_PASSWORD}}",
  "contactUserName": "MVP4 Tester",
  "contactPhone": "13800000000",
  "companyName": "mvp4_api_demo_company",
  "domain": "mvp4demo.localhost",
  "packageId": "{{PACKAGE_ID}}",
  "expireTime": "2099-12-31 23:59:59",
  "accountCount": 10,
  "status": "0",
  "remark": "MVP v4 API test tenant"
}
```

### 解析租户

```http
GET {{API_BASE_URL}}/auth/tenant/resolve?tenantCode=mvp4demo
```

```http
GET {{API_BASE_URL}}/auth/tenant/resolve?domain=mvp4demo.localhost
```

```http
GET {{API_BASE_URL}}/auth/tenant/resolve
Host: mvp4demo.{{SAAS_BASE_DOMAIN}}
```

预期响应：

```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "tenantId": "mvp4demo",
    "tenantCode": "mvp4demo",
    "domain": "mvp4demo.localhost",
    "status": "0"
  }
}
```

### 租户错误区分

不存在租户预期：

```json
{
  "code": "TENANT_NOT_FOUND",
  "msg": "租户不存在"
}
```

停用租户预期：

```json
{
  "code": "TENANT_DISABLED",
  "msg": "租户已停用"
}
```

过期租户预期：

```json
{
  "code": "TENANT_EXPIRED",
  "msg": "租户已过期"
}
```

具体 `code` 类型可为数字或字符串，但三类错误必须稳定可区分。

## 执行记录模板

| 用例 ID | 结果 | 证据 | 缺陷编号 | 备注 |
|---|---|---|---|---|
| API-P0-001 | 待执行 | 待补充 | - | - |
| API-P0-002 | 待执行 | 待补充 | - | - |
| API-P0-003 | 待执行 | 待补充 | - | - |
| API-P0-004 | 待执行 | 待补充 | - | - |
| API-P0-005 | 待执行 | 待补充 | - | - |
| API-P0-006 | 待执行 | 待补充 | - | - |
| API-P0-007 | 待执行 | 待补充 | - | - |
| API-P0-008 | 待执行 | 待补充 | - | - |
| API-P0-009 | 待执行 | 待补充 | - | - |
| API-P0-010 | 待执行 | 待补充 | - | - |
| API-P0-011 | 待执行 | 待补充 | - | - |
| API-P0-012 | 待执行 | 待补充 | - | - |
| API-P0-013 | 待执行 | 待补充 | - | - |
| API-P0-014 | 待执行 | 待补充 | - | - |
| API-P0-015 | 待执行 | 待补充 | - | - |

## 缺陷复现模板

```markdown
### DEFECT-[编号] [标题]

- 严重级别：P0/P1/P2
- 关联用例：API-P0-xxx
- 环境：
- 前置数据：
- 复现步骤：
- 期望结果：
- 实际结果：
- 请求样例：
- 响应样例：
- 日志/截图/命令证据：
- 初步归属：后端/前端/DBA/DevOps/待判定
```

## Go/No-Go 报告模板

```markdown
# MVP v4 API 验收 Go/No-Go 报告

## 结论

- 建议：Go / No-Go / Conditional Go
- 理由：

## 通过列表

| 用例 ID | 证据 |
|---|---|

## 失败列表

| 用例 ID | 缺陷 | 阻塞性 |
|---|---|---|

## 质量风险

## 发布建议
```
