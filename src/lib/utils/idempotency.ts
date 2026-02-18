/**
 * 幂等性工具类
 * 为后端API调用提供请求ID和重复检测
 */

export interface IdempotentRequest {
  requestId: string;
  timestamp: number;
  fingerprint?: string;
}

export class IdempotencyManager {
  private static cache = new Map<string, { timestamp: number; result?: any }>();
  private static readonly CACHE_TTL = 30 * 60 * 1000; // 30分钟

  /**
   * 生成唯一的请求ID
   */
  static generateRequestId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 9);
    const userAgent = typeof navigator !== 'undefined' ? 
      navigator.userAgent.slice(-10) : 'server';
    return `${timestamp}-${random}-${btoa(userAgent).slice(-6)}`;
  }

  /**
   * 为特定操作生成指纹（用于检测重复操作）
   */
  static generateFingerprint(data: Record<string, any>): string {
    const normalized = JSON.stringify(data, Object.keys(data).sort());
    return btoa(normalized).replace(/[^a-zA-Z0-9]/g, '').slice(-16);
  }

  /**
   * 检查是否为重复请求
   */
  static isDuplicateRequest(key: string): boolean {
    const cached = this.cache.get(key);
    if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
      return true;
    }
    return false;
  }

  /**
   * 缓存请求结果
   */
  static cacheRequest(key: string, result?: any): void {
    this.cache.set(key, {
      timestamp: Date.now(),
      result,
    });
    
    // 定期清理过期缓存
    this.cleanupExpired();
  }

  /**
   * 获取缓存的请求结果
   */
  static getCachedResult(key: string): any {
    const cached = this.cache.get(key);
    if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
      return cached.result;
    }
    return null;
  }

  /**
   * 清理过期的缓存
   */
  private static cleanupExpired(): void {
    const now = Date.now();
    for (const [key, cached] of this.cache.entries()) {
      if (now - cached.timestamp > this.CACHE_TTL) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * 创建带幂等性的API调用包装器
   */
  static withIdempotency<T>(
    operation: (requestId: string) => Promise<T>,
    fingerprintData?: Record<string, any>
  ): (customRequestId?: string) => Promise<T> {
    return async (customRequestId?: string): Promise<T> => {
      const requestId = customRequestId || this.generateRequestId();
      const fingerprint = fingerprintData ? this.generateFingerprint(fingerprintData) : '';
      const cacheKey = fingerprint ? `${fingerprint}-${requestId}` : requestId;

      // 检查是否为重复请求
      if (this.isDuplicateRequest(cacheKey)) {
        const cachedResult = this.getCachedResult(cacheKey);
        if (cachedResult !== null) {
          console.warn('Returning cached result for duplicate request:', cacheKey);
          return cachedResult;
        }
      }

      try {
        const result = await operation(requestId);
        this.cacheRequest(cacheKey, result);
        return result;
      } catch (error) {
        // 对于错误，不缓存结果，但标记请求已处理
        this.cacheRequest(cacheKey, null);
        throw error;
      }
    };
  }
}

/**
 * 为Supabase操作添加幂等性支持
 */
export const createIdempotentSupabaseOperation = <T>(
  operation: (client: any, requestId: string) => Promise<T>
) => {
  return IdempotencyManager.withIdempotency(async (requestId: string) => {
    const { supabase } = await import('@/integrations/supabase/client');
    return operation(supabase, requestId);
  });
};

/**
 * 防重复提交装饰器
 */
export const preventDuplicateSubmission = (target: any, propertyName: string, descriptor: PropertyDescriptor) => {
  const method = descriptor.value;
  const submittingKey = `_${propertyName}_submitting`;

  descriptor.value = async function (...args: any[]) {
    if (this[submittingKey]) {
      console.warn(`Duplicate submission prevented for ${propertyName}`);
      return;
    }

    this[submittingKey] = true;
    try {
      return await method.apply(this, args);
    } finally {
      this[submittingKey] = false;
    }
  };

  return descriptor;
};