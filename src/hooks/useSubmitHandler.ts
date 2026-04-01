import { useState, useRef, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

interface UseSubmitHandlerOptions {
  onSuccess?: (result?: any) => void;
  onError?: (error: any) => void;
  successMessage?: string;
  debounceMs?: number;
  enableIdempotency?: boolean;
  generateRequestId?: () => string;
}

interface SubmitState {
  isSubmitting: boolean;
  hasSubmitted: boolean;
  lastRequestId?: string;
}

/**
 * 防抖和幂等性处理的通用提交钩子
 * 解决网络卡顿时多次点击导致重复提交的问题
 */
export const useSubmitHandler = (options: UseSubmitHandlerOptions = {}) => {
  const {
    onSuccess,
    onError,
    successMessage = 'Operation completed successfully!',
    debounceMs = 1000,
    enableIdempotency = true,
    generateRequestId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  } = options;

  const { toast } = useToast();
  const [state, setState] = useState<SubmitState>({
    isSubmitting: false,
    hasSubmitted: false,
  });

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const requestCacheRef = useRef<Map<string, Promise<any>>>(new Map());
  const lastSubmissionRef = useRef<number>(0);

  const resetState = useCallback(() => {
    setState({
      isSubmitting: false,
      hasSubmitted: false,
    });
  }, []);

  const handleSubmit = useCallback(async <T>(
    submitFn: (requestId?: string) => Promise<T>,
    options?: {
      bypassDebounce?: boolean;
      customRequestId?: string;
    }
  ): Promise<T | null> => {
    const now = Date.now();
    const timeSinceLastSubmission = now - lastSubmissionRef.current;

    // 防抖检查
    if (!options?.bypassDebounce && timeSinceLastSubmission < debounceMs) {
      console.warn('Submit attempt blocked by debounce');
      return null;
    }

    // 生成或使用自定义请求ID
    const requestId = options?.customRequestId || (enableIdempotency ? generateRequestId() : undefined);

    // 幂等性检查：如果相同的请求正在处理中，返回现有的Promise
    if (enableIdempotency && requestId && requestCacheRef.current.has(requestId)) {
      console.warn('Duplicate request detected, returning existing promise');
      return requestCacheRef.current.get(requestId)!;
    }

    // 防止重复提交
    if (state.isSubmitting) {
      console.warn('Submit attempt blocked - already submitting');
      return null;
    }

    setState(prev => ({
      ...prev,
      isSubmitting: true,
      lastRequestId: requestId,
    }));

    lastSubmissionRef.current = now;

    // 清除之前的防抖定时器
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    try {
      // 创建提交Promise
      const submitPromise = submitFn(requestId);

      // 如果启用幂等性，缓存这个Promise
      if (enableIdempotency && requestId) {
        requestCacheRef.current.set(requestId, submitPromise);
      }

      const result = await submitPromise;

      setState(prev => ({
        ...prev,
        isSubmitting: false,
        hasSubmitted: true,
      }));

      // 显示成功消息
      if (successMessage) {
        toast({
          title: "Success",
          description: successMessage,
        });
      }

      // 调用成功回调
      onSuccess?.(result);

      // 清理缓存
      if (enableIdempotency && requestId) {
        setTimeout(() => {
          requestCacheRef.current.delete(requestId);
        }, 30000); // 30秒后清理缓存
      }

      return result;
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        isSubmitting: false,
      }));

      // 显示错误消息
      toast({
        title: "Error",
        description: error.message || 'An error occurred',
        variant: "destructive",
      });

      // 调用错误回调
      onError?.(error);

      // 清理缓存
      if (enableIdempotency && requestId) {
        requestCacheRef.current.delete(requestId);
      }

      throw error;
    }
  }, [state.isSubmitting, debounceMs, enableIdempotency, generateRequestId, successMessage, toast, onSuccess, onError]);

  // 创建带防抖的提交函数
  const debouncedSubmit = useCallback(<T>(
    submitFn: (requestId?: string) => Promise<T>,
    delay: number = debounceMs
  ): Promise<T | null> => {
    return new Promise((resolve) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(async () => {
        try {
          const result = await handleSubmit(submitFn, { bypassDebounce: true });
          resolve(result);
        } catch (error) {
          resolve(null);
        }
      }, delay);
    });
  }, [handleSubmit, debounceMs]);

  return {
    ...state,
    handleSubmit,
    debouncedSubmit,
    resetState,
  };
};

/**
 * 简化版本，用于基本的按钮防抖
 */
export const useButtonSubmit = (submitFn: () => Promise<void>, options?: UseSubmitHandlerOptions) => {
  const { handleSubmit, isSubmitting } = useSubmitHandler(options);

  const submit = useCallback(async () => {
    await handleSubmit(async () => {
      await submitFn();
    });
  }, [handleSubmit, submitFn]);

  return {
    submit,
    isSubmitting,
  };
};