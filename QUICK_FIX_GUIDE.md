# 数据库乱码问题 - 快速修复指南

## 问题症状
- API 返回的中文显示为乱码（如 `åœ¨çº¿è´­ç‰©è½¦ç³»ç»Ÿ`）
- 数据库中的中文数据无法正确显示

## 快速解决（3 个步骤）

### 第 1 步：修改配置文件
**文件**: `backend/src/main/resources/application.yml`

```yaml
datasource:
  url: jdbc:mysql://localhost:3306/ai_delivery?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Shanghai&useSSL=false&allowPublicKeyRetrieval=true&autoReconnect=true&connectionInitSql=SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci
```

**关键参数**: `connectionInitSql=SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci`

### 第 2 步：更新数据库
```bash
# 删除乱码数据
docker-compose exec -T mysql mysql -u root -prootpassword -e "DROP DATABASE ai_delivery;"

# 创建新数据库
docker-compose exec -T mysql mysql -u root -prootpassword -e "CREATE DATABASE ai_delivery CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 加载初始化脚本
docker-compose exec -T mysql mysql -u root -prootpassword < database/init.sql

# 加载演示数据（关键：使用 --default-character-set=utf8mb4）
docker-compose exec -T mysql mysql -u root -prootpassword --default-character-set=utf8mb4 ai_delivery < database/demo_data.sql
```

### 第 3 步：重新编译并重启
```bash
./scripts/stop-all.sh
cd backend && mvn clean package -DskipTests
./scripts/start-all.sh
```

## 验证
```bash
# 验证数据库数据
docker-compose exec -T mysql mysql -u root -prootpassword --default-character-set=utf8mb4 ai_delivery -e "SELECT name FROM project;"

# 验证 API
curl http://localhost:8080/api/projects | python3 -m json.tool
```

## 关键要点
1. ✅ **JDBC URL** 必须包含 `connectionInitSql=SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci`
2. ✅ **数据加载** 必须使用 `--default-character-set=utf8mb4`
3. ✅ **数据库** 创建时必须指定 `CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`

## 预防措施
- 在项目初期就配置正确的字符集
- 不要依赖系统默认字符集
- 在所有 SQL 脚本头部添加：
  ```sql
  SET NAMES utf8mb4;
  SET CHARACTER SET utf8mb4;
  ```

