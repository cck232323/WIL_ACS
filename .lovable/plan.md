

## 问题诊断

付费 Campaign 注册时报错 `Could not find the function public.create_activity_order(activity_id_param) in the schema cache`。

**根因**: 云端 Supabase 数据库里**不存在**这三个 RPC 函数：
- `public.create_activity_order(uuid)`
- `public.mark_order_paid(uuid)`  
- `public.create_refund(uuid, int, text)`

虽然 `supabase/migrations/20260201000000_merchant_commerce.sql` 里写了它们的定义,但该 migration 在云端从未被应用（migrations 文件夹按项目规则是只读的）。`orders` 表本身存在,但触发"创建订单"的 RPC 函数缺失,所以前端调用 `supabase.rpc('create_activity_order')` 直接 404。

`OrderService.markOrderPaid` 和 `createRefund` 同样会失败,只是当前流程还没走到。

## 解决方案

通过新建一个数据库 migration,补齐这三个 RPC 函数,使付费 Campaign 注册→创建订单→Stripe 跳转→标记已付→（必要时退款）整个链路打通。

## 实施步骤

**1. 新建 migration**:补齐三个函数

- `create_activity_order(activity_id_param uuid) returns public.orders`
  - 校验登录、活动存在、`price_cents > 0`、必须挂在 merchant 下
  - `INSERT INTO orders (...) ON CONFLICT (user_id, activity_id) DO UPDATE SET updated_at = now() RETURNING *`
  - 兼容现有 unique 约束,重复点击复用 pending 订单
  - `SECURITY DEFINER`、`SET search_path = public`

- `mark_order_paid(order_id_param uuid) returns public.orders`
  - 仅本人 + status='pending' 才能改为 'paid'、写 `paid_at`
  - 用于 Stripe 回调成功后由 `confirm-checkout` edge function 调用

- `create_refund(order_id_param uuid, amount_cents_param int, reason_param text) returns public.refunds`
  - 校验调用者是该 merchant 的 owner/admin
  - 写 refund + 把 order 改为 'refunded'

**2. 验证现有 RLS 与字段**
- `orders` 表已有 RLS（用户/商家可查、用户可建）— SECURITY DEFINER 函数会以函数所有者身份绕过 RLS,无需额外策略
- `refunds` 表当前缺少 INSERT 策略,但 SECURITY DEFINER 的 INSERT 不受 RLS 限制 ✓

**3. 不改的内容**
- 不改 `OrderService.ts`（前端调用签名已正确）
- 不改 `ActivityRegistration.tsx`
- 不动 `client.ts` / `types.ts`
- 不改 edge functions（`create-checkout`/`confirm-checkout` 现有逻辑保留）

## 验收

- 在 `/activities/.../register` 选择付费活动 → 点击「Pay & Register」→ 不再出现 schema cache 错误
- 跳转到 Stripe Checkout 页
- 支付成功回调后 order 状态变 paid,registration 创建成功

## 风险

- 若该 Campaign 没有挂 `merchant_id`,函数会抛 `Paid activities must belong to a merchant` —— 这是预期校验。如果用户的测试 campaign 没绑定商家会暴露另一个数据问题（需要后续在「创建付费活动」流程里强制选商家）。本次先按设计抛清晰错误。

