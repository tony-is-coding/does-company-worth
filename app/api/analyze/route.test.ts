import { describe, it, expect } from 'vitest'
import { z } from 'zod'

// Test the Zod schema validation logic
// Integration tests for the full API route would require:
// 1. Mock database connections
// 2. Mock Redis connections
// 3. Mock Claude API calls
// 4. Next.js request/response handling
//
// For full E2E testing, use Playwright tests instead

const BodySchema = z.object({
  companyName: z.string().min(1).max(100),
  careerStage: z.enum(['junior', 'mid', 'senior']),
  jd: z.string().min(100, 'JD 至少需要 100 字'),
  reviews: z.string().default(''),
  other: z.string().default(''),
})

describe('POST /api/analyze validation', () => {
  const validBody = {
    companyName: '测试公司',
    careerStage: 'mid' as const,
    jd: 'A'.repeat(100),
    reviews: '',
    other: '',
  }

  it('accepts valid input', () => {
    const result = BodySchema.safeParse(validBody)
    expect(result.success).toBe(true)
  })

  it('rejects JD shorter than 100 characters', () => {
    const invalidBody = { ...validBody, jd: 'short' }
    const result = BodySchema.safeParse(invalidBody)
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('100')
    }
  })

  it('rejects empty company name', () => {
    const invalidBody = { ...validBody, companyName: '' }
    const result = BodySchema.safeParse(invalidBody)
    expect(result.success).toBe(false)
  })

  it('rejects company name longer than 100 characters', () => {
    const invalidBody = { ...validBody, companyName: 'A'.repeat(101) }
    const result = BodySchema.safeParse(invalidBody)
    expect(result.success).toBe(false)
  })

  it('rejects invalid careerStage', () => {
    const invalidBody = { ...validBody, careerStage: 'invalid' }
    const result = BodySchema.safeParse(invalidBody)
    expect(result.success).toBe(false)
  })

  it('accepts all valid career stages', () => {
    const stages = ['junior', 'mid', 'senior'] as const
    stages.forEach((stage) => {
      const body = { ...validBody, careerStage: stage }
      const result = BodySchema.safeParse(body)
      expect(result.success).toBe(true)
    })
  })

  it('applies default values for optional fields', () => {
    const minimalBody = {
      companyName: '测试公司',
      careerStage: 'mid' as const,
      jd: 'A'.repeat(100),
    }
    const result = BodySchema.safeParse(minimalBody)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.reviews).toBe('')
      expect(result.data.other).toBe('')
    }
  })
})