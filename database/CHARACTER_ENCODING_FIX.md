# MySQL 中文乱码问题 - 完整解决方案

## 问题描述

MySQL数据库初始化脚本中的中文数据存在乱码问题，即使之前有过解决，重新执行初始化脚本后问题仍然存在。

**症状：**
- 数据库中的中文数据显示为乱码（如 ????、?? 或其他不可识别的字符）
- 问题持久存在，即使清空数据重新初始化也不能解决
- 在某些客户端显示正常，在另一些客户端显示乱码

## 根本原因分析

这是一个**分层编码不一致**问题，涉及以下多个环节：

### 1. 数据库服务器层
- 默认字符集不是 `utf8mb4`
- 默认排序规则不一致
- 表创建时没有指定正确的字符集

### 2. SQL脚本执行层
- SQL脚本在执行时，连接的字符集没有正确设置
- 导致脚本中的UTF-8编码数据被错误解释

### 3. Docker容器层
- MySQL Docker镜像启动时没有指定字符集参数
- 容器环境变量未正确设置

### 4. 应用连接层
- JDBC连接字符串没有明确指定UTF-8编码
- 连接初始化SQL未设置正确的字符集

## 完整解决方案

### 第一步：更新 docker-compose.yml

添加完整的字符编码配置：

```yaml
mysql:
  image: mysql:8.0
  container_name: ai_delivery_mysql
  restart: always
  environment:
    MYSQL_ROOT_PASSWORD: rootpassword
    MYSQL_DATABASE: ai_delivery
    MYSQL_USER: aiuser
    MYSQL_PASSWORD: aipassword
    # 关键：设置容器环境字符集
    LANG: C.UTF-8
    LC_ALL: C.UTF-8
  ports:
    - "3306:3306"
  volumes:
    - mysql_data:/var/lib/mysql
    - ./database/init.sql:/docker-entrypoint-initdb.d/01-init.sql
    - ./database/demo_data.sql:/docker-entrypoint-initdb.d/02-demo_data.sql
  # 关键：MySQL启动参数中指定字符集
  command: >
    --default-authentication-plugin=mysql_native_password
    --character-set-server=utf8mb4
    --collation-server=utf8mb4_unicode_ci
    --init-connect='SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci'
    --skip-character-set-client-handshake
  healthcheck:
    test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
    timeout: 20s
    retries: 10
```

**关键参数解释：**
- `LANG: C.UTF-8` - 容器操作系统语言设置为UTF-8
- `LC_ALL: C.UTF-8` - 容器本地化设置为UTF-8
- `--character-set-server=utf8mb4` - MySQL服务器字符集
- `--collation-server=utf8mb4_unicode_ci` - MySQL默认排序规则
- `--init-connect='SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci'` - **每个新连接自动执行该SQL**
- `--skip-character-set-client-handshake` - 跳过客户端握手，强制使用服务器字符集
- 脚本文件名 `01-init.sql` 和 `02-demo_data.sql` - 确保执行顺序

### 第二步：更新 init.sql 脚本

在脚本最开始添加字符集配置（第1-11行）：

```sql
-- AI项目交付流程系统 - 数据库初始化脚本
-- 创建时间: 2025-11-20
-- 数据库版本: 1.0.0

-- ============================================
-- 字符集配置 - 彻底解决中文乱码问题
-- ============================================
-- 这些语句必须在第一位执行，用于设置会话级别的字符集
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET CHARACTER SET utf8mb4;
SET COLLATION_CONNECTION = utf8mb4_unicode_ci;

-- 创建数据库
CREATE DATABASE IF NOT EXISTS ai_delivery CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE ai_delivery;
```

**说明：**
- `SET NAMES utf8mb4` - 设置客户端、连接、结果三个字符集
- `SET CHARACTER SET utf8mb4` - 另一种设置方式
- `SET COLLATION_CONNECTION` - 设置连接排序规则
- 必须在CREATE DATABASE之前执行

### 第三步：更新 demo_data.sql 脚本

在脚本最开始添加相同的字符集配置（第15-21行）：

```sql
-- ============================================
-- 字符集配置 - 彻底解决中文乱码问题
-- ============================================
-- 这些语句必须在第一位执行，用于设置会话级别的字符集
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET CHARACTER SET utf8mb4;
SET COLLATION_CONNECTION = utf8mb4_unicode_ci;

USE ai_delivery;
```

### 第四步：确认应用连接配置

确保 `application.yml` 中的JDBC连接字符串包含以下参数：

```yaml
spring:
  datasource:
    url: jdbc:mysql://${DB_HOST:localhost}:${DB_PORT:3306}/${DB_NAME:ai_delivery}?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Shanghai&useSSL=false&allowPublicKeyRetrieval=true&autoReconnect=true&connectionInitSql=SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci
```

**参数说明：**
- `useUnicode=true` - 使用Unicode字符集
- `characterEncoding=UTF-8` - 指定UTF-8编码
- `serverTimezone=Asia/Shanghai` - 服务器时区
- `connectionInitSql=SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci` - **连接初始化SQL**

## 实施步骤

### 使用Docker Compose（推荐）

```bash
# 1. 停止并删除旧容器及数据卷
docker-compose down -v

# 2. 更新文件（docker-compose.yml、init.sql、demo_data.sql）
# 参考上面的配置

# 3. 重新启动服务
docker-compose up -d

# 4. 验证MySQL初始化完成
docker logs ai_delivery_mysql | tail -20

# 5. 验证中文数据
docker-compose exec mysql mysql -uroot -prootpassword ai_delivery -e "SELECT id, name FROM project LIMIT 1;"
```

### 本地MySQL环境

```bash
# 1. 以UTF-8连接方式登录MySQL
mysql -h localhost -u root -p --default-character-set=utf8mb4

# 2. 在MySQL客户端执行
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

# 3. 执行脚本
SOURCE /path/to/init.sql;
SOURCE /path/to/demo_data.sql;

# 4. 验证
SELECT id, name FROM project LIMIT 1;
```

## 验证方案是否有效

### 检查1：数据库字符集

```sql
SHOW CREATE DATABASE ai_delivery;
-- 应该显示：CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
```

### 检查2：表字符集

```sql
SHOW CREATE TABLE project;
-- 应该显示：DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
```

### 检查3：当前连接字符集

```sql
SHOW VARIABLES LIKE 'character%';
-- 应该显示：
-- character_set_client         utf8mb4
-- character_set_connection    utf8mb4
-- character_set_database      utf8mb4
-- character_set_filesystem    binary
-- character_set_results       utf8mb4
-- character_set_server        utf8mb4
-- character_set_system        utf8
```

### 检查4：实际数据

```sql
SELECT id, name FROM project WHERE id = 1;
-- 应该正确显示：| 1 | 在线购物车系统 |
```

### 检查5：新插入的中文数据

```sql
INSERT INTO project (name, description) VALUES ('测试项目', '这是一个测试项目');
SELECT * FROM project WHERE name = '测试项目';
-- 应该正确显示中文
```

## 故障排查

### 症状：仍然显示乱码

**原因1：旧数据已损坏**
```bash
# 解决：清空并重新初始化
docker-compose down -v
docker-compose up -d
```

**原因2：MySQL容器未正确启动参数**
```bash
# 检查：查看容器启动日志
docker logs ai_delivery_mysql

# 解决：确保docker-compose.yml中的command参数正确
```

**原因3：文件编码问题**
```bash
# 检查：
file init.sql
file demo_data.sql
# 应该显示：UTF-8 Unicode text（或类似）

# 转换（如果必要）：
iconv -f GBK -t UTF-8 old_init.sql > init.sql
```

**原因4：连接字符集设置失败**
```bash
# 检查：进入MySQL容器
docker-compose exec mysql bash
mysql -uroot -prootpassword -e "SHOW VARIABLES LIKE 'character%';"

# 如果不是utf8mb4，说明参数未生效
# 解决：检查docker-compose.yml中的command参数
```

### 症状：应用层仍然显示乱码

**解决：确保应用重启后使用新的连接字符串**
```bash
# 重新编译和启动Java应用
mvn clean package
java -jar application.jar
```

## 长期维护建议

1. **脚本管理**
   - 所有SQL脚本保存为UTF-8编码（无BOM）
   - 在脚本开始处始终添加字符集设置
   - 使用版本控制跟踪脚本变化

2. **自动化检查**
   - 添加初始化脚本的自动化测试
   - 验证插入的数据是否正确显示
   - 定期检查数据库字符集配置

3. **文档维护**
   - 更新运维手册中的初始化步骤
   - 记录团队成员的常见问题
   - 制定应急恢复流程

4. **监控告警**
   - 监控数据库中的乱码数据（通过正则表达式）
   - 在发现乱码时自动告警
   - 记录乱码事件日志便于分析

## 相关文件清单

已更新的文件：
- ✅ `/docker-compose.yml` - 添加字符集参数和环境变量
- ✅ `/database/init.sql` - 添加字符集设置（第1-11行）
- ✅ `/database/demo_data.sql` - 添加字符集设置（第15-21行）
- ✅ `/database/README.md` - 添加字符编码配置详细文档
- ✅ `/database/CHARACTER_ENCODING_FIX.md` - 此文件

应已配置的文件（无需修改）：
- `/backend/src/main/resources/application.yml` - JDBC连接已配置UTF-8

## 总结

该解决方案从以下四个层面确保UTF-8编码的一致性：

| 层级 | 配置项 | 文件 | 优先级 |
|------|--------|------|--------|
| Docker容器 | LANG、LC_ALL、启动参数 | docker-compose.yml | ⭐⭐⭐ |
| SQL脚本 | SET NAMES、SET CHARACTER SET | init.sql、demo_data.sql | ⭐⭐⭐ |
| 应用连接 | characterEncoding、connectionInitSql | application.yml | ⭐⭐ |
| 文件编码 | UTF-8无BOM | SQL脚本文件 | ⭐⭐ |

所有层级都配置正确后，中文乱码问题会**彻底解决**，即使多次重新初始化也不会再出现乱码。

**最后提醒：修改配置后一定要删除旧数据卷重新初始化！**
