

# Admin 内容审核系统实施计划

## 概述
为 AwareNet 添加管理员内容审核功能。所有新创建的 Campaign、Community、Small Business 在公共页面发布前需经 Admin 审核。

## 现有数据库资源分析

| 实体 | 现有审核字段 | 需要新增 |
|------|-------------|---------|
| `activities` | `review_status`, `review_notes`, `reviewed_at` | 无需新增 |
| `merchants` | `verification_status`, `status` | 可复用 `verification_status` + `status` |
| `groups` | 无 | 需新增 `review_status`, `review_notes`, `reviewed_at` |

## 实施步骤

### 1. 数据库迁移
- 为 `groups` 表添加 `review_status` (default `'pending'`), `review_notes` (text, nullable), `reviewed_at` (timestamptz, nullable) 三个列
- 更新 `src/integrations/supabase/types.ts` 以反映 groups 表的新列

### 2. 创建时设置为待审核状态
- **Activities**: 创建时 `review_status` 改为 `'pending'`（当前是 `'live'`），涉及 `ProfileData.ts` 和 `ActivityService.ts`
- **Groups**: 创建时 `review_status` 设为 `'pending'`，涉及 `GroupService.ts`
- **Merchants**: 创建时 `status` 设为 `'pending'`（已是默认值），`verification_status` 设为 `'unverified'`

### 3. 公共页面过滤（仅显示已审核内容）
- `Activities.tsx` / `ActivityService.getActivities()`: 过滤条件改为仅 `review_status = 'live'`
- `Groups.tsx` / `GroupService.getGroups()`: 添加 `review_status = 'approved'` 过滤
- `ForMerchants.tsx` 等商家列表: 仅显示 `verification_status = 'verified'` 的商家
- `FeaturedActivities.tsx`, `RecommendedActivities.tsx`, `NearbyActivities.tsx`: 确保同样过滤

### 4. Admin 权限检测
- 创建 `src/hooks/useAdminRole.ts` hook，通过 `supabase.auth.getUser()` 读取 `user_metadata.role === 'admin'` 判断
- 注意：这是基于现有的注册时 role 字段机制（存储在 auth metadata 中）

### 5. Admin Dashboard 页面 (`src/pages/AdminDashboard.tsx`)
- 新增路由 `/admin`，仅 admin 角色可访问（非 admin 用户重定向到首页）
- 三个 Tab：Pending Campaigns / Pending Communities / Pending Small Businesses
- 每个 Tab 显示待审核内容列表
- 每项内容可执行：**Approve**（通过）或 **Reject**（拒绝 + 输入原因）
- Approve：更新对应表的 review_status 为 `'live'`/`'approved'`/`'verified'`，设置 `reviewed_at`
- Reject：更新 review_status 为 `'rejected'`，将 admin 输入的原因写入 `review_notes`，设置 `reviewed_at`

### 6. Navigation 中添加 Admin 入口
- 在 `Navigation.tsx` 中，当用户为 admin 时显示 "Admin Dashboard" 链接

### 7. Profile 页面显示审核状态
- 在 `ProfileView.tsx` 的 My Campaigns / My Communities / Merchant Profiles 卡片上添加审核状态 Badge：
  - `pending` → 黄色 "Pending Review"
  - `live`/`approved`/`verified` → 绿色 "Approved"
  - `rejected` → 红色 "Rejected" + 显示 `review_notes` 作为拒绝原因
- 被拒绝的内容不可编辑，仅可查看原因，用户需重新创建

### 8. 修复已有构建错误
- 修复 `UserService.ts` 中的 TypeScript 错误（`user_id` 列不存在于 profiles 表）

## 技术细节

```text
创建流程:
  User creates Campaign/Community/Merchant
    → status = 'pending'
    → invisible on public pages
    → visible on user's own profile with "Pending Review" badge

审核流程:
  Admin opens /admin dashboard
    → sees all pending items across 3 tabs
    → clicks Approve → status = 'live'/'approved'/'verified'
    → or clicks Reject → enters reason → status = 'rejected', review_notes = reason

公共可见性:
  Public pages query only approved/live/verified items
  User profile shows ALL own items with status badges
```

## 涉及文件

| 操作 | 文件 |
|------|------|
| 新建 | `supabase/migrations/add_groups_review_fields.sql` |
| 新建 | `src/hooks/useAdminRole.ts` |
| 新建 | `src/pages/AdminDashboard.tsx` |
| 修改 | `src/integrations/supabase/types.ts` (groups 表新列) |
| 修改 | `src/App.tsx` (新增 /admin 路由) |
| 修改 | `src/components/Navigation.tsx` (admin 入口) |
| 修改 | `src/pages/profile/ProfileData.ts` (创建时 pending) |
| 修改 | `src/pages/profile/ProfileView.tsx` (审核状态 badge) |
| 修改 | `src/lib/services/ActivityService.ts` (创建时 pending, 过滤) |
| 修改 | `src/lib/services/GroupService.ts` (创建时 pending, 过滤) |
| 修改 | `src/lib/services/MerchantService.ts` (过滤) |
| 修改 | `src/lib/services/UserService.ts` (修复构建错误) |
| 修改 | `src/pages/Activities.tsx` (过滤) |
| 修改 | `src/pages/Groups.tsx` (过滤) |

