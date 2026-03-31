# TODOS

## TODO 1: 报告自动清理（90天 Cron Job）
**What:** 实现 Vercel Cron Job，每天自动删除超过 90 天的报告记录。
**Why:** v1 选择手动清理，但随着用户量增长，忘记清理会导致存储持续膨胀和成本上升。
**Pros:** 无需手动干预；存储成本可控；符合隐私政策承诺。
**Cons:** 需要 Vercel Pro（Cron Jobs 是 Pro 功能）；需要测试确保不误删活跃报告。
**Context:** 当前 DB schema 有 `created_at` 字段。SQL: `DELETE FROM reports WHERE created_at < NOW() - INTERVAL '90 days' AND status != 'pending'`。
**Depends on:** 基础 DB schema 完成后可实现。

---

## TODO 2: 接入正式支付（Ping++ 或微信小程序内购）
**What:** 替换 v1 手动微信转账，接入自动化支付流程。
**Why:** 手动收款无法规模化。当有稳定付费用户后，手动处理每笔订单会成为瓶颈。
**Pros:** 自动化收款；支持退款；可接入订阅模式。
**Cons:** 需要营业执照/商户资质（Ping++ 要求）；接入周期 1-2 周；有手续费（约 0.6%）。
**Context:** 候选方案：Ping++（聚合支付，支持微信+支付宝，文档完善）vs 微信小程序内购（如果后续做小程序版本）。根据 v1 用户来源（网页 vs 小程序）决定。
**Depends on:** v1 验证付费需求（目标：20 个手动付费用户）后启动。

---

## TODO 3: Redis 限流失败时的 fail-open 处理
**What:** 在限流中间件里 try/catch Redis 调用，失败时 fail-open 而非 fail-closed。
**Why:** 外部审查发现的关键缺口——Redis 连接失败时无错误处理，会导致所有请求被静默拒绝，用户看到空白页面，产品完全不可用。
**Pros:** 提升可用性；Redis 故障不影响核心功能；符合"系统设计为 3am 疲惫的工程师"原则。
**Cons:** fail-open 意味着 Redis 故障期间限流失效，可能有短暂滥用风险（可接受）。
**Context:** 实现位置：`lib/rateLimit.ts`。模式：`try { await redis.incr(key) } catch (e) { logger.error('Redis rate limit failed', e); return { allowed: true, remaining: -1 } }`
**Depends on:** Redis 限流基础实现完成后添加。
