

## 问题诊断

用户在 Vercel 部署版（`wil-acs.vercel.app`）付费 Campaign 流程中：
1. 点击 **Pay & Register** → 跳转 Stripe Checkout
2. 在 Stripe 页面点浏览器 **Back** 按钮 → 返回 `/activities/374ddc94-...` → **404: NOT_FOUND**

### 根本原因

这**不是** Supabase / Stripe 的问题，是 **Vercel 的 SPA fallback 配置缺失**。

- 项目用 React Router（`BrowserRouter`），所有路由都由前端 JS 处理。
- 浏览器 Back 让 Vercel 直接收到对 `/activities/:id` 的 GET 请求，Vercel 在文件系统找不到 `activities/374ddc94-...html`，于是返回它自己的 **404: NOT_FOUND** 页（截图里那张白色卡片就是 Vercel 默认 404，不是我们应用的 NotFound 页）。
- Lovable 自家的 `.lovable.app` 域名有内置 SPA fallback，所以同样操作在 `waggle-meet.lovable.app` 不会 404 —— 只有 Vercel 部署版会复现。
- 项目仓库里目前**没有** `vercel.json`,所以 Vercel 没有任何 rewrites 规则把未知路径回退到 `index.html`。

> 注：Stripe `success_url` / `cancel_url` 一般指向 `/payment-success` 等路由，同样会受这个问题影响 —— 哪怕用户付完款，从 Stripe 跳回时也可能 404。所以这一修同时解决了多个潜在 404。

## 解决方案

在仓库根目录新增一个 `vercel.json`,配置 SPA rewrite：所有未匹配静态资源的请求都 fallback 到 `/index.html`,交给 React Router 处理。

### 文件改动

**新建 `vercel.json`**:

```json
{
  "rewrites": [
    { "source": "/((?!.*\\.).*)", "destination": "/index.html" }
  ]
}
```

说明：
- `(?!.*\.)` 排除所有带文件扩展名的路径(如 `/assets/foo.js`、`/favicon.ico`、`/sw.js`),避免静态资源被误改写。
- 其余所有路径(`/activities/xxx`、`/payment-success`、`/groups/xxx` …) 全部回退到 `index.html`,React Router 接管。
- 不影响 `/api/*`(本项目无),也不影响 Lovable 自家域名(那边有内置 fallback,`vercel.json` 只在 Vercel 上生效)。

### 不改的内容

- 不改任何 React 代码 —— `NotFound.tsx`、`App.tsx` 路由表已经正确,只是请求根本没机会到 React。
- 不改 Supabase / 边缘函数 —— 与本问题无关。
- 不改 `cancel_url` / `success_url` —— 修复 fallback 后这些路径自动可用。

## 验收

1. 部署后再次走付费流程 → 跳到 Stripe → 点 Back
2. 应正确回到 Activity Detail 页面(React Router 渲染),不再出现 Vercel 404
3. 直接在地址栏输入 `https://wil-acs.vercel.app/activities/任意id` 也应能正常加载
4. 静态资源(`/assets/*.js`、`/favicon.ico`、`/sw.js`)仍按原样 200 返回,未被改写

## 风险

- 极低。该 rewrite 是 Vercel 部署 React SPA 的官方推荐写法,与现有路由完全兼容。

