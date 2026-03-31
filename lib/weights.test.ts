import { describe, it, expect } from 'vitest'
import { calculateVerdict, type DimensionKey } from '../lib/weights'

const fullScores = (score: number): Record<DimensionKey, number> => ({
  salary: score, growth: score, industry: score, promotion: score,
  training: score, culture: score, workload: score, risk: score,
})

describe('calculateVerdict', () => {
  it('returns 强烈推荐 when weighted score ≥ 7.5 and no veto', () => {
    const result = calculateVerdict(fullScores(9), 'mid')
    expect(result.verdict).toBe('强烈推荐')
    expect(result.vetoTriggered).toBe(false)
  })

  it('returns 谨慎考虑 when weighted score is 5.0–7.4', () => {
    const result = calculateVerdict(fullScores(6), 'mid')
    expect(result.verdict).toBe('谨慎考虑')
  })

  it('returns 不建议入职 when weighted score < 5.0', () => {
    const result = calculateVerdict(fullScores(4), 'mid')
    expect(result.verdict).toBe('不建议入职')
  })

  it('downgrades 强烈推荐 to 谨慎考虑 when any dimension < 3.0 (veto)', () => {
    const scores = { ...fullScores(9), workload: 2.5 }
    const result = calculateVerdict(scores, 'mid')
    expect(result.verdict).toBe('谨慎考虑')
    expect(result.vetoTriggered).toBe(true)
    expect(result.vetoedDimension).toBe('workload')
  })

  it('veto does not upgrade 不建议入职', () => {
    const scores = { ...fullScores(3), workload: 1.0 }
    const result = calculateVerdict(scores, 'mid')
    expect(result.verdict).toBe('不建议入职')
    expect(result.vetoTriggered).toBe(true)
  })

  it('applies correct weights for junior stage (training=25%)', () => {
    // junior: training=25%, salary=10%
    // high training score should push weighted score up
    const scores = { ...fullScores(5), training: 10 }
    const result = calculateVerdict(scores, 'junior')
    // weighted = 5*0.75 + 10*0.25 = 3.75 + 2.5 = 6.25
    expect(result.weightedScore).toBeCloseTo(6.25, 1)
    expect(result.verdict).toBe('谨慎考虑')
  })

  it('applies correct weights for senior stage (industry=25%)', () => {
    const scores = { ...fullScores(5), industry: 10 }
    const result = calculateVerdict(scores, 'senior')
    // weighted = 5*0.75 + 10*0.25 = 6.25
    expect(result.weightedScore).toBeCloseTo(6.25, 1)
  })

  it('boundary: score exactly 7.5 with no veto → 强烈推荐', () => {
    // Need to construct scores that produce exactly 7.5 weighted
    // For mid: all equal scores → weighted = score
    const scores = fullScores(7.5)
    const result = calculateVerdict(scores, 'mid')
    expect(result.verdict).toBe('强烈推荐')
  })

  it('boundary: score exactly 3.0 does NOT trigger veto', () => {
    const scores = { ...fullScores(8), workload: 3.0 }
    const result = calculateVerdict(scores, 'mid')
    expect(result.vetoTriggered).toBe(false)
  })
})
