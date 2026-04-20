
## 问题诊断

上一次的 patch 把 Supabase auth token 从 `localStorage` 重定向到了 `sessionStorage`（带 tabId 前缀）。理论上每个标签页 sessionStorage 隔离，但用户反馈**同一浏览器不同窗口仍强制账号统一**。

根本原因有两个：

### 1. `sessionStorage` 在"复制标签页"时会被克隆
当用户用 Ctrl+T 新开标签或从书签打开新窗口时，sessionStorage 是空的 → 会生成新 tabId ✓ 正常。
但如果用户用 **Ctrl+Click 链接 / 中键点击 / 复制标签页** 打开新窗口，浏览器会**复制 sessionStorage**（包括 `__tab_id`），导致两个标签共享同一个 tabId 前缀，session 就又冲突了。

### 2. Supabase 的 BroadcastChannel 跨标签同步
Supabase JS v2 默认开启 `BroadcastChannel`（基于 `storageKey`）在所有同源标签间广播 auth 事件。即使 storage 隔离了，A 标签登录时会广播 `SIGNED_IN` 事件，B 标签的 client 收到后会**用 A 的 session 覆盖自己**。这才是"强制账号统一"的真正元凶。

### 3. 还有一个细节
当前 patch 只拦截 `sb-*-auth-token`，但 Supabase 还会写 `sb-*-auth-token-code-verifier` 等辅助键，部分场景下漏拦截会导致 PKCE 流程错乱。

## 解决方案

需要做三件事：

### A. 屏蔽 BroadcastChannel（核心修复）
在 patch 文件中再覆盖 `window.BroadcastChannel`，对名称包含 `sb-` 或 `supabase` 的频道返回一个 no-op 实例。这样不同标签的 Supabase client 不再互相通知，session 完全独立。

### B. 修复 tabId 复制问题
检测 sessionStorage 中的 `__tab_id` 是否同时被另一个活跃标签占用：
- 用 `BroadcastChannel`（自己的，非 sb-）做一次 ping，如果 100ms 内有人响应同 tabId，就重新生成
- 或更简单：把 tabId 与 `performance.timeOrigin` 绑定，重复时强制重建

### C. 扩大拦截范围
把 `isAuthKey` 的判断从 `includes("-auth-token")` 改成 `startsWith("sb-")`，覆盖所有 Supabase 写入的 key（token、code-verifier、provider-token 等）。

## 文件改动

**仅修改一个文件**：`src/integrations/supabase/multiSessionPatch.ts`

不动其他业务文件，不动 client.ts，不动 main.tsx（已经在引入了）。

## 关键代码片段

```typescript
// 1. 扩大拦截范围
const isSupabaseKey = (k: string) =>
  typeof k === "string" && k.startsWith("sb-");

// 2. 检测 tabId 冲突，复制标签时重建
const claimChannel = new BroadcastChannel("__tab_id_claim");
let tabId = sessionStorage.getItem("__tab_id");
if (tabId) {
  // 询问是否有别的标签正在用同一个 tabId
  const conflict = await new Promise<boolean>((resolve) => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === "claim_ack" && e.data.tabId === tabId) resolve(true);
    };
    claimChannel.addEventListener("message", handler);
    claimChannel.postMessage({ type: "claim", tabId });
    setTimeout(() => { claimChannel.removeEventListener("message", handler); resolve(false); }, 80);
  });
  if (conflict) tabId = null; // 强制重建
}
// 响应其他标签的 claim
claimChannel.addEventListener("message", (e) => {
  if (e.data?.type === "claim" && e.data.tabId === sessionStorage.getItem("__tab_id")) {
    claimChannel.postMessage({ type: "claim_ack", tabId: e.data.tabId });
  }
});

// 3. 关键：屏蔽 Supabase 的 BroadcastChannel 跨标签同步
const OriginalBC = window.BroadcastChannel;
window.BroadcastChannel = class PatchedBC extends OriginalBC {
  constructor(name: string) {
    if (name.startsWith("sb-") || name.includes("supabase")) {
      // 返回一个隔离的、唯一名称的频道，让 Supabase 永远收不到其他标签的消息
      super(`${name}__tab_${sessionStorage.getItem("__tab_id")}`);
    } else {
      super(name);
    }
  }
} as any;
```

由于 `installMultiSessionStorage()` 目前是同步函数，但 tabId 冲突检测需要异步等待 80ms。处理方式：把异步检测放在后台进行，初始时**先用临时 tabId** 启动，检测到冲突后再 `location.reload()`（仅在确实冲突时）。或者更简单：**直接在每次启动时无条件重建 tabId**——代价是同标签刷新会丢失登录，需要重新登录。

**取舍方案**：保留 tabId 持久化（刷新不丢登录），通过"心跳广播"在启动后 200ms 内检测冲突，发现冲突则重建 tabId 并清空当前 sessionStorage 中的 sb-* 数据，然后触发一次 `supabase.auth.getSession()` 让 AuthContext 自然变为未登录态（无需 reload）。

## 预期效果

| 场景 | 之前 | 修复后 |
|---|---|---|
| 同浏览器新开标签登录账号 B | A 标签被覆盖为 B | A、B 各自独立 ✓ |
| 同浏览器复制标签 | 共享 session | 检测到冲突自动隔离 ✓ |
| 同标签刷新 | 保持登录 | 保持登录 ✓ |
| 跨设备 | 互不影响 | 互不影响 ✓ |
| Ctrl+点击链接打开新标签 | 继承同账号 | 新标签变未登录态（符合多账号测试预期）✓ |

## 风险

- 屏蔽 BroadcastChannel 后，同标签的 logout 不会广播到"其他标签"——但本来就是要这个隔离效果。
- 如果用户期望"在 A 标签 logout 同时 B 标签也 logout"，这个方案会破坏该行为。但根据用户需求"多账号并行登录"，这正是想要的。
