import logger from '../../utils/logger';
import crypto from 'crypto';

/**
 * 缓存条目
 */
interface CacheEntry<T> {
  key: string;
  value: T;
  createdAt: Date;
  expiresAt: Date;
  hits: number;
  size: number;
  metadata?: any;
}

/**
 * 缓存统计
 */
export interface CacheStats {
  totalEntries: number;
  totalSize: number; // 字节
  hitRate: number; // 0-1
  totalHits: number;
  totalMisses: number;
  averageEntrySize: number;
  memoryUsagePercent: number;
}

/**
 * 缓存管理器
 * 提供高效的内存缓存和持久化缓存支持
 */
export class CacheManager {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private stats = {
    hits: 0,
    misses: 0
  };
  private maxCacheSize = 100 * 1024 * 1024; // 100MB
  private cleanupInterval: NodeJS.Timeout | null = null;
  private static instance: CacheManager;

  private constructor() {
    this.startCleanup();
    logger.info('CacheManager initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): CacheManager {
    if (!CacheManager.instance) {
      CacheManager.instance = new CacheManager();
    }
    return CacheManager.instance;
  }

  /**
   * 生成缓存键
   */
  generateKey(namespace: string, ...args: any[]): string {
    const str = JSON.stringify([namespace, ...args]);
    return `${namespace}:${crypto.createHash('md5').update(str).digest('hex')}`;
  }

  /**
   * 设置缓存
   */
  set<T>(key: string, value: T, ttlSeconds: number = 3600, metadata?: any): void {
    const size = this.getObjectSize(value);

    // 检查是否会超过缓存大小限制
    const currentSize = Array.from(this.cache.values()).reduce((sum, entry) => sum + entry.size, 0);
    if (currentSize + size > this.maxCacheSize) {
      this.evictLRU(Math.ceil((currentSize + size - this.maxCacheSize) / 1024)); // 删除足够的空间
    }

    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + ttlSeconds);

    this.cache.set(key, {
      key,
      value,
      createdAt: new Date(),
      expiresAt,
      hits: 0,
      size,
      metadata
    });

    logger.debug(`Cache set: ${key} (TTL: ${ttlSeconds}s, Size: ${this.formatBytes(size)})`);
  }

  /**
   * 获取缓存
   */
  get<T>(key: string): T | undefined {
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      return undefined;
    }

    // 检查是否过期
    if (new Date() > entry.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      logger.debug(`Cache expired: ${key}`);
      return undefined;
    }

    entry.hits++;
    this.stats.hits++;
    logger.debug(`Cache hit: ${key} (${entry.hits} total hits)`);

    return entry.value as T;
  }

  /**
   * 删除缓存
   */
  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      logger.debug(`Cache deleted: ${key}`);
    }
    return deleted;
  }

  /**
   * 清空缓存
   */
  clear(): void {
    const count = this.cache.size;
    this.cache.clear();
    logger.info(`Cache cleared: ${count} entries removed`);
  }

  /**
   * 检查缓存是否存在
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    // 检查是否过期
    if (new Date() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  /**
   * 获取缓存或执行函数
   */
  async getOrSet<T>(
    key: string,
    fn: () => Promise<T>,
    ttlSeconds: number = 3600
  ): Promise<T> {
    // 尝试从缓存获取
    const cached = this.get<T>(key);
    if (cached !== undefined) {
      return cached;
    }

    // 执行函数
    const result = await fn();

    // 存储到缓存
    this.set(key, result, ttlSeconds);

    return result;
  }

  /**
   * 批量获取缓存
   */
  mget(keys: string[]): Record<string, any> {
    const result: Record<string, any> = {};

    keys.forEach(key => {
      const value = this.get(key);
      if (value !== undefined) {
        result[key] = value;
      }
    });

    return result;
  }

  /**
   * 批量设置缓存
   */
  mset(entries: Array<{ key: string; value: any; ttl?: number }>): void {
    entries.forEach(entry => {
      this.set(entry.key, entry.value, entry.ttl || 3600);
    });
  }

  /**
   * 按前缀删除缓存
   */
  deleteByPrefix(prefix: string): number {
    let count = 0;
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
        count++;
      }
    }

    logger.info(`Cache entries deleted by prefix '${prefix}': ${count}`);
    return count;
  }

  /**
   * 获取缓存统计
   */
  getStats(): CacheStats {
    const entries = Array.from(this.cache.values());
    const totalSize = entries.reduce((sum, entry) => sum + entry.size, 0);
    const totalHits = this.stats.hits;
    const totalMisses = this.stats.misses;
    const hitRate = totalHits + totalMisses > 0 ? totalHits / (totalHits + totalMisses) : 0;

    return {
      totalEntries: this.cache.size,
      totalSize,
      hitRate: Math.round(hitRate * 10000) / 10000,
      totalHits,
      totalMisses,
      averageEntrySize: this.cache.size > 0 ? totalSize / this.cache.size : 0,
      memoryUsagePercent: Math.round((totalSize / this.maxCacheSize) * 10000) / 10000
    };
  }

  /**
   * 获取热点数据（高频访问的缓存）
   */
  getHotData(limit: number = 10): Array<{
    key: string;
    hits: number;
    size: number;
    expiresIn: number; // 秒
  }> {
    return Array.from(this.cache.values())
      .sort((a, b) => b.hits - a.hits)
      .slice(0, limit)
      .map(entry => ({
        key: entry.key,
        hits: entry.hits,
        size: entry.size,
        expiresIn: Math.max(0, Math.floor((entry.expiresAt.getTime() - new Date().getTime()) / 1000))
      }));
  }

  /**
   * LRU淘汰机制
   */
  private evictLRU(spaceMB: number): void {
    const spaceBytes = spaceMB * 1024;
    const entries = Array.from(this.cache.values())
      .sort((a, b) => (a.hits - b.hits) || (a.createdAt.getTime() - b.createdAt.getTime()));

    let freedSpace = 0;
    for (const entry of entries) {
      if (freedSpace >= spaceBytes) break;
      this.cache.delete(entry.key);
      freedSpace += entry.size;
    }

    logger.info(`LRU eviction: Freed ${this.formatBytes(freedSpace)} space`);
  }

  /**
   * 启动定期清理过期缓存
   */
  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      const now = new Date();
      let cleanedCount = 0;

      for (const [key, entry] of this.cache.entries()) {
        if (now > entry.expiresAt) {
          this.cache.delete(key);
          cleanedCount++;
        }
      }

      if (cleanedCount > 0) {
        logger.debug(`Cache cleanup: Removed ${cleanedCount} expired entries`);
      }
    }, 60000); // 每分钟检查一次
  }

  /**
   * 停止清理
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * 计算对象大小（粗略估计）
   */
  private getObjectSize(obj: any): number {
    const str = JSON.stringify(obj);
    return Buffer.byteLength(str, 'utf8');
  }

  /**
   * 格式化字节大小
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * 导出缓存数据（用于持久化）
   */
  export(): Array<{
    key: string;
    value: any;
    expiresAt: Date;
    metadata?: any;
  }> {
    return Array.from(this.cache.values())
      .filter(entry => new Date() <= entry.expiresAt)
      .map(entry => ({
        key: entry.key,
        value: entry.value,
        expiresAt: entry.expiresAt,
        metadata: entry.metadata
      }));
  }

  /**
   * 导入缓存数据
   */
  import(data: Array<{ key: string; value: any; expiresAt: Date; metadata?: any }>): void {
    data.forEach(item => {
      const ttl = Math.max(0, Math.floor((item.expiresAt.getTime() - new Date().getTime()) / 1000));
      if (ttl > 0) {
        this.set(item.key, item.value, ttl, item.metadata);
      }
    });

    logger.info(`Cache imported: ${data.length} entries`);
  }
}

export const cacheManager = CacheManager.getInstance();
export default cacheManager;
