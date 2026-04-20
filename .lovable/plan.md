
问题分析:

当前 `src/integrations/supabase/client.ts` 使用 `localStorage` 作为 auth storage。所有标签页/窗口在同一浏览器配置下共享 `localStorage`,导致:
- A 标签页登录账号 X → localStorage 写入 session
- B 标签页登录账号 Y → localStorage 覆盖为 Y
- A 标签页刷新 → 自动变成账号 Y

但用户说"多端口、多设备"也冲突。多设备(不同浏览器/电脑)本不应该共享 localStorage,所以"多设备冲突"很可能是因为:
1. 预览域名 `id-preview--xxx.lovable.app` 和发布域名 `waggle-meet.lovable.app` 各自独立,但同一域名跨设备因 Supabase 默认 single session 行为也会刷 token 抢占。
2. 更核心: Supabase 默认 storageKey 全局相同,加上 `autoRefreshToken` 在多个标签并发刷新会让某一个 refresh token 失效(日志已出现 `refresh_token_not_found`)。

**但 client.ts 是受保护的自动生成文件,不能直接改。** 需要换思路:在浏览器层做隔离,让每个标签页/窗口拥有独立的 session 存储。

解决方案:

不修改 `client.ts`(受保护),而是创建一个**辅助 supabase 客户端**用于多账号并行场景,或者更简单 — 通过 `AuthContext` 层面提供一个**每标签页独立 session storage 适配器**,在 App 启动时把 `localStorage` 中的 session 复制到 `sessionStorage` 并接管。

但最干净的官方做法是改 `client.ts` 的 storage 为 `sessionStorage` 或带前缀的隔离 storage。鉴于该文件标记为"do not edit",我会:

**方案: 创建 `src/integrations/supabase/multiSessionPatch.ts`,在 `main.tsx` 引入,在客户端初始化前替换 `localStorage` 的 supabase auth key 行为,使每个标签页拥有独立 session。**

实现步骤:

1. **新建 `src/integrations/supabase/multiSessionPatch.ts`**
   - 导出一个 `installMultiSessionStorage()` 函数
   - 给当前标签页生成/获取一个 `tabId`(存在 `sessionStorage`)
   - 用 `Proxy` 包装 `window.localStorage`,拦截以 `sb-` 开头的 auth key 读写,改为读写 `sb-<tabId>-...` 的 sessionStorage 键
   - 这样每个标签拥有完全独立的 session,互不覆盖

2. **修改 `src/main.tsx`**
   - 在 `import App` 之前调用 `installMultiSessionStorage()`,确保 supabase client 初始化时已经看到隔离后的 storage

3. **修改 `src/contexts/AuthContext.tsx`**
   - 不需要改逻辑,onAuthStateChange 自然按隔离后的 session 工作
   - 仅在 `signOut` 后清理当前 tab 的 sessionStorage 残留(可选)

4. **不改动文件**
   - `src/integrations/supabase/client.ts`(受保护)
   - `src/integrations/supabase/types.ts`(受保护)
   - 其他业务代码

技术细节:

```typescript
// multiSessionPatch.ts (核心思路)
export function installMultiSessionStorage() {
  let tabId = sessionStorage.getItem('__tab_id');
  if (!tabId) {
    tabId = crypto.randomUUID();
    sessionStorage.setItem('__tab_id', tabId);
  }
  const prefix = `tab-${tabId}-`;
  const isAuthKey = (k: string) => k.startsWith('sb-') && k.includes('-auth-token');

  const original = window.localStorage;
  const wrapped: Storage = {
    getItem: (k) => isAuthKey(k) ? sessionStorage.getItem(prefix + k) : original.getItem(k),
    setItem: (k, v) => isAuthKey(k) ? sessionStorage.setItem(prefix + k, v) : original.setItem(k, v),
    removeItem: (k) => isAuthKey(k) ? sessionStorage.removeItem(prefix + k) : original.removeItem(k),
    clear: () => original.clear(),
    key: (i) => original.key(i),
    get length() { return original.length; },
  };
  Object.defineProperty(window, 'localStorage', { value: wrapped, configurable: true });
}
```

效果:
- 每个标签页/窗口都有独立 `tabId`,session token 写入隔离的 sessionStorage 命名空间
- A 标签登录账号 X,B 标签登录账号 Y,互不影响
- 关闭标签页后该 session 自动消失(符合多账号测试场景)
- 不同设备本来就不共享 storage,顺带也解决跨设备 token 抢占(因为不再写 localStorage,广播事件不会触发其他设备/标签强制刷新)

边界:
- 同一标签刷新:sessionStorage 保留,session 仍在 ✓
- 关闭标签:session 消失,需要重新登录(多账号测试这是预期)
- 如果用户希望"关闭标签也保留登录",可后续增加一个 opt-in 开关

风险:
- 替换 `window.localStorage` 必须在 supabase client 模块加载前执行,所以必须在 `main.tsx` 顶部、`import App` 之前

文件改动总结:
- 新增: `src/integrations/supabase/multiSessionPatch.ts`
- 修改: `src/main.tsx`(顶部增加一行 import + 调用)
- 不改: 其他任何业务文件

