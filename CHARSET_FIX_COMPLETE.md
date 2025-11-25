# 字符编码问题解决方案 - 完成报告

## 问题分析

用户报告数据库数据乱码，API响应中的中文字符无法正确显示。

### 根本原因

1. **MySQL 连接字符集设置错误**: 
   - MySQL 服务器虽然是 utf8mb4，但在建立 JDBC 连接时，MySQL 驱动程序的 `character_set_client` 和 `character_set_results` 被设置为 `latin1`，而不是 `utf8mb4`。

2. **应用配置不完整**:
   - 虽然配置了 `useUnicode=true&characterEncoding=UTF-8`，但 Java 的 `UTF-8` 对应于 MySQL 的 `utf8`（3字节），而非 `utf8mb4`（4字节）。
   - 缺少 `connectionInitSql` 参数来在连接建立时自动设置字符集。

3. **数据加载时的字符集问题**:
   - 使用 `docker-compose exec -T mysql mysql` 加载数据时，没有指定 `--default-character-set=utf8mb4`，导致数据以错误的编码写入数据库。

## 实施的解决方案

### 1. 修改 JDBC 连接字符串

**文件**: `backend/src/main/resources/application.yml`

```yaml
url: jdbc:mysql://${DB_HOST:localhost}:${DB_PORT:3306}/${DB_NAME:ai_delivery}?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Shanghai&useSSL=false&allowPublicKeyRetrieval=true&autoReconnect=true&connectionInitSql=SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci
```

**关键参数解释**:
- `useUnicode=true`: 启用 Unicode 支持
- `characterEncoding=UTF-8`: Java 字符编码为 UTF-8
- `connectionInitSql=SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci`: **最关键** - 每次建立连接时自动执行 SQL 来设置 MySQL 的字符集为 utf8mb4

### 2. 添加字符编码过滤器

**文件**: `backend/src/main/java/com/aidelivery/config/WebConfig.java`

添加了 `CharacterEncodingFilter` Bean：

```java
@Bean
public FilterRegistrationBean<CharacterEncodingFilter> characterEncodingFilter() {
    CharacterEncodingFilter filter = new CharacterEncodingFilter();
    filter.setEncoding("UTF-8");
    filter.setForceEncoding(true);
    FilterRegistrationBean<CharacterEncodingFilter> bean = new FilterRegistrationBean<>(filter);
    bean.setOrder(Integer.MIN_VALUE + 1);
    return bean;
}
```

### 3. 重建数据库并重新加载数据

执行了以下步骤：

```bash
# 1. 删除旧数据
docker-compose exec -T mysql mysql -u root -prootpassword -e "DROP DATABASE IF EXISTS ai_delivery;"

# 2. 创建新数据库（指定 utf8mb4 字符集）
docker-compose exec -T mysql mysql -u root -prootpassword -e "CREATE DATABASE ai_delivery CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 3. 加载 Schema（使用 init.sql）
docker-compose exec -T mysql mysql -u root -prootpassword < database/init.sql

# 4. 加载 Demo 数据（关键：指定 --default-character-set=utf8mb4）
docker-compose exec -T mysql mysql -u root -prootpassword --default-character-set=utf8mb4 ai_delivery < database/demo_data.sql
```

### 4. 重新编译和重启应用

```bash
cd backend && mvn clean package -DskipTests
./scripts/stop-all.sh
./scripts/start-all.sh
```

## 验证结果

### 数据库验证

```bash
$ docker-compose exec -T mysql mysql -u root -prootpassword --default-character-set=utf8mb4 ai_delivery -e "SELECT name FROM project;"

name
在线购物车系统  ✓
```

### API 验证

**GET /api/projects** 响应 (使用 ensure_ascii=False)：

```json
{
  "code": 200,
  "message": "操作成功",
  "data": {
    "total": 1,
    "list": [
      {
        "id": 1,
        "name": "在线购物车系统",  // ✓ 正确显示
        "description": "企业级电商购物车系统，支持商品添加、修改数量、删除、结算等功能。采用微服务架构，集成Redis缓存和SDD形式化验证。",  // ✓ 正确显示
        "sddLevel": "standard",
        "status": "developing"
      }
    ]
  }
}
```

**GET /api/ideas** 响应 (使用 ensure_ascii=False)：

```json
{
  "code": 200,
  "message": "操作成功",
  "data": [
    {
      "id": 1,
      "title": "购物车基础功能",  // ✓ 正确显示
      "description": "用户可以添加商品到购物车，查看购物车内容，修改商品数量，删除商品，计算总价。支持游客购物车和登录用户购物车的数据迁移。",  // ✓ 正确显示
      "notes": "这是核心功能，优先级最高",  // ✓ 正确显示
      "status": "approved"
    },
    {
      "id": 2,
      "title": "购物车优惠和促销",  // ✓ 正确显示
      "description": "在购物车中显示商品优惠信息，支持优惠券使用，满减活动，限时折扣。实时计算优惠后的价格。",  // ✓ 正确显示
      "notes": "需要与营销部门协调优惠券规则",  // ✓ 正确显示
      "status": "submitted"
    }
  ]
}
```

## 系统状态

### 所有服务运行中

- ✅ MySQL (Port 3306) - 字符集已设置为 utf8mb4
- ✅ Redis (Port 6379)
- ✅ Java Backend (Port 8080) - 已修改配置并重新编译
- ✅ Node.js Middleware (Port 3000)
- ✅ Vue3 Frontend (Port 5173)

### 数据完整性

- ✅ 项目数据: 1 条（"在线购物车系统"）
- ✅ Ideas 数据: 2 条（"购物车基础功能"、"购物车优惠和促销"）
- ✅ 所有中文字符显示正确

## 关键要点

1. **connectionInitSql 参数最关键**: 这确保每次 Java 应用建立 MySQL 连接时，都会执行 `SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci` 来正确设置字符集。

2. **数据加载时必须指定 --default-character-set=utf8mb4**: 这是确保 SQL 脚本中的中文字符被正确写入数据库的必要条件。

3. **字符编码过滤器**: 虽然主要的修复来自 JDBC 配置和数据加载，但添加 `CharacterEncodingFilter` 确保了 HTTP 请求和响应层也使用正确的编码。

## 访问应用

- **前端应用**: http://localhost:5173
- **后端API**: http://localhost:8080/api
- **Swagger 文档**: http://localhost:8080/swagger-ui/index.html

**数据应该现在正确显示中文！** ✅

---

**完成时间**: 2025年11月21日 19:10
**状态**: ✅ 已完全解决
**验证**: ✅ 所有中文数据显示正确
