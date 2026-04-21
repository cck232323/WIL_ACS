

## 问题诊断

Nearby Campaigns 仍混入远距离（甚至跨城市）活动，根因在 `src/hooks/useNearbyActivities.ts` 第 83-86 行的过滤逻辑 + 数据库现状。

### 数据现状（刚查云端 4 条 live 活动）

| title | location | latitude | longitude |
|---|---|---|---|
| pay | Sydney | **NULL** | NULL |
| Melbourne Community Clean-Up Day | Carlton Gardens, Melbourne | **NULL** | NULL |
| testest4 | home | **NULL** | NULL |
| test campaign 1 | Canberra | **NULL** | NULL |

**所有活动的 `latitude` / `longitude` 都是 NULL** —— 创建活动表单从未做过地理编码（没把 location 文本转成经纬度写库）。

### 代码 bug（双重失效）

```ts
.map(activity => {
  if (activity.latitude && activity.longitude) {
    // 算距离
    return { ...activity, distance };
  }
  return activity as NearbyActivity;   // ← 没经纬度时 distance=undefined
})
.filter(activity => {
  const dist = activity.distance;
  return !dist || dist <= maxDistance; // ← BUG: !undefined === true → 全部放行
})
```

两个独立 bug：
1. **保留无坐标活动**：`!dist` 对 `undefined` 为 true，所以**所有没有经纬度的活动一律保留** → 截图里 Sydney/Melbourne/Canberra 全混进来。
2. **0 距离也被误判**：`!0 === true`，正好 0 km 的活动也会走这条路径（虽不影响过滤结果，但语义错误）。

另外 `slice(0, 3)` 在 `NearbyActivities.tsx` 又只取前 3 条，由于排序时 `distance || Infinity` 把 undefined 排到最后，但**前面没坐标的也照样保留**，再 sort 后实际显示的是 "前 3 条凑数"，离用户根本不近。

## 解决方案

分两步，先治标（过滤逻辑）再治本（写入坐标）。

### 步骤 1 — 修复过滤逻辑（必做）

修改 `src/hooks/useNearbyActivities.ts`：
- **严格筛选**：没有 `latitude`/`longitude` 的活动直接**剔除**，不再放行。
- **明确比较**：`typeof distance === 'number' && distance <= maxDistance`，避免 falsy 误判。
- **空状态处理**：若过滤后为 0 条，组件自然不渲染（`NearbyActivities.tsx` 已有 `length === 0 return null`）。

```ts
const withDistance = activities
  .filter(a => typeof a.latitude === 'number' && typeof a.longitude === 'number')
  .map(a => ({
    ...a,
    distance: calculateDistance(userLocation.lat, userLocation.lng, a.latitude!, a.longitude!),
  }))
  .filter(a => a.distance <= maxDistance)
  .sort((a, b) => a.distance - b.distance);
```

### 步骤 2 — 让创建活动时写入坐标（治本，建议同时做）

调研 `CauseProfileFormDialog.tsx` / `Activities.tsx` 的创建表单（暂未读，本步会先确认）。预期方案：
- 用户填写 `location` 字段后，调用 **OpenStreetMap Nominatim** 免费地理编码 API（无需 key）：`https://nominatim.openstreetmap.org/search?q=<location>&format=json&limit=1`，把返回的 lat/lon 写入 `activities.latitude` / `longitude`。
- 在 `ActivityService.createActivity` 里，若调用方未提供经纬度但提供了 location，自动调用一次地理编码（前端调用，免后端依赖）。
- **不在本次修复中回填历史 4 条数据**（用户后续重建即可，或如需要再做一次性脚本）。

> 备注：如果确认只想先解决"远距离活动混入"的展示问题，可以**只做步骤 1**。这样现状是没有任何活动有坐标 → Nearby Campaigns 区块直接不显示（符合"附近真没有"语义），不再误导。

## 文件改动

- 修改：`src/hooks/useNearbyActivities.ts`（过滤逻辑收紧）
- 修改：`src/lib/services/ActivityService.ts` 的 `createActivity`（步骤 2，加 Nominatim 地理编码）
- 修改：`src/lib/validations/schemas.ts` 的 `createActivitySchema`（接受可选 latitude/longitude，便于前端预先填）—— 仅步骤 2 需要

## 不改的内容

- 不改 `NearbyActivities.tsx`（其 0 条隐藏逻辑已正确）
- 不改 RLS / 数据库
- 不批量回填历史活动坐标（除非你要求）

## 验收

1. 当前数据下，Nearby Campaigns 区块**完全不显示**（4 条都没坐标）—— 符合"附近真无活动"。
2. 步骤 2 完成后，新建活动会自动写入经纬度，10 km 内的才出现在该区块；跨城（如悉尼用户看墨尔本活动）一律被过滤。
3. 距离徽章显示真实公里数。

## 风险

- Nominatim 免费 API 有 1 req/s 速率限制 + 必须带 `User-Agent`。创建活动是低频操作，可接受；调用失败时降级为不写经纬度（活动仍能创建，只是不进 Nearby）。

---

**请确认采用哪个范围**：
- A. 只做步骤 1（最小修复，立即止血）
- B. 步骤 1 + 步骤 2（治本，新活动自动出现在 Nearby）

