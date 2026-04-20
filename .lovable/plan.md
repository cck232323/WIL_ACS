

## 这个坑绕开了一半，还有一层没堵

### 图里说的是 supabase-js v1 的 `multiTab: true`
v2 已经把 `multiTab` 选项移除了（[官方 commit](https://github.com/supabase/supabase-js/commit/b59d0b3d)），所以没法直接传 `multiTab: false`。但 v2 用**新机制**实现了等价的跨标签同步，分三层：

| 同步层 | 当前 patch 是否堵住 |
|---|---|
| ① `localStorage` 共享 sb-* token | ✓ 已重定向到 sessionStorage（带 tabId 前缀） |
| ② `BroadcastChannel` 跨标签广播 auth 事件 | ✓ 已按 tabId 改名隔离 |
| ③ `navigatorLock` / `processLock`（v2 新增）跨标签竞争 token 刷新锁 | ✗ **没堵** |

第 ③ 层就是图里那个坑在 v2 的真正等价物。多个标签同时 `autoRefreshToken`，会通过 **Web Locks API**（`navigator.locks`）抢同一个锁名（基于 storageKey）。即使 storage 已隔离，锁名相同 → 一个标签刷新时另一个被阻塞或得到旧 token，依旧能让一个账号"被踢"。

### 修复方案

只改 `src/integrations/supabase/multiSessionPatch.ts` **一个文件**，新增第 4 步：劫持 `navigator.locks.request`，对锁名包含 `sb-` / `lock:sb-` / `auth-token` 的请求，把锁名追加 `__tab_${tabId}` 后再调用原方法。这样每个标签拥有独立的锁命名空间，不再互相竞争。

```ts
// 追加到 installMultiSessionStorage() 末尾
if (typeof navigator !== "undefined" && (navigator as any).locks?.request) {
  const locks = (navigator as any).locks;
  const origRequest = locks.request.bind(locks);
  locks.request = (name: string, ...rest: any[]) => {
    const isSbLock =
      typeof name === "string" &&
      (name.startsWith("sb-") ||
        name.startsWith("lock:sb-") ||
        name.includes("auth-token"));
    const finalName = isSbLock ? `${name}__tab_${tabId}` : name;
    return origRequest(finalName, ...rest);
  };
}
```

### 顺便加固

- `client.ts` 受保护不能改，但 patch 已把 `localStorage` 整体替换为 `wrapped`，supabase v2 创建 client 时拿到的就是隔离版的 storage，等价于"自定义 storage"。
- 由于不再写 `localStorage`，原生 `storage` 事件天然不会跨标签触发 supabase-js 的 storage listener，第 ④ 层无需额外处理。

### 改动清单

- 修改：`src/integrations/supabase/multiSessionPatch.ts`（追加 `navigator.locks.request` 劫持，约 12 行）
- 不改：其他任何文件

### 预期效果

| 场景 | 现状 | 修复后 |
|---|---|---|
| 同浏览器 2 个新标签登 A、B | 大概率独立（已修复） | 完全独立 ✓ |
| 长时间挂着 → autoRefresh 触发 | 可能某标签被踢 → `refresh_token_not_found` | 各自独立刷新，互不干扰 ✓ |
| Ctrl+点击复制标签 | 已检测冲突重建 tabId | 同上 ✓ |

