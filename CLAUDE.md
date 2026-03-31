# does-company-worth

AI-powered company analysis for Chinese job seekers.

## Setup

```bash
# 1. Start local services
docker compose up -d

# 2. Configure env
cp .env.example .env.local
# Edit .env.local — fill in ANTHROPIC_AUTH_TOKEN and HMAC_SECRET

# 3. Install and run
npm install
npm run dev
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_AUTH_TOKEN` | API key (sk-sp...) |
| `ANTHROPIC_BASE_URL` | `https://coding.dashscope.aliyuncs.com/apps/anthropic` |
| `ANTHROPIC_MODEL` | `glm-5` |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/does_company_worth` |
| `REDIS_URL` | `redis://localhost:6379` |
| `HMAC_SECRET` | Random 32-char string |

## Testing

```bash
npm test          # unit tests (vitest)
npm run test:e2e  # E2E tests (playwright, requires running server)
```

Framework: Vitest (unit), Playwright (E2E)

## Architecture

```
POST /api/analyze
  ├── HMAC token 验证
  ├── Redis 限流 (fail-open)
  ├── 输入验证 (JD ≥ 100字)
  ├── UUID → DB(pending) → 流第一个 chunk
  ├── Claude API 流式调用
  │   ├── 成功 → Zod 验证 → DB(done)
  │   └── 失败 → DB(failed)
  └── SSE 流结束

GET /api/report/[id]
  ├── done    → 200 + 报告 JSON
  ├── pending → 202
  ├── failed  → 错误详情
  └── 不存在  → 404
```

## Key Files

- `lib/weights.ts` — career-stage weights + verdict logic
- `lib/claude.ts` — Claude API streaming + Zod validation
- `lib/rateLimit.ts` — Redis rate limiting (fail-open) + HMAC
- `app/api/analyze/route.ts` — streaming analysis endpoint
- `app/api/report/[id]/route.ts` — report retrieval
- `components/InputForm.tsx` — input form
- `components/ReportView.tsx` — report display with radar chart
