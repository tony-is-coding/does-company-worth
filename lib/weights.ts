export type CareerStage = 'junior' | 'mid' | 'senior'

export type DimensionKey =
  | 'salary'
  | 'growth'
  | 'industry'
  | 'promotion'
  | 'training'
  | 'culture'
  | 'workload'
  | 'risk'

export const DIMENSION_LABELS: Record<DimensionKey, string> = {
  salary: '薪酬竞争力',
  growth: '公司发展前景',
  industry: '行业稳定性',
  promotion: '晋升空间',
  training: '培训/成长体系',
  culture: '企业文化适配',
  workload: '工作强度压力',
  risk: '风险预警',
}

export const WEIGHTS: Record<CareerStage, Record<DimensionKey, number>> = {
  junior: {
    salary: 0.10, growth: 0.15, industry: 0.05, promotion: 0.20,
    training: 0.25, culture: 0.15, workload: 0.05, risk: 0.05,
  },
  mid: {
    salary: 0.25, growth: 0.20, industry: 0.15, promotion: 0.10,
    training: 0.05, culture: 0.10, workload: 0.10, risk: 0.05,
  },
  senior: {
    salary: 0.15, growth: 0.15, industry: 0.25, promotion: 0.10,
    training: 0.05, culture: 0.10, workload: 0.10, risk: 0.10,
  },
}

export type Verdict = '强烈推荐' | '谨慎考虑' | '不建议入职'

export function calculateVerdict(
  scores: Record<DimensionKey, number>,
  stage: CareerStage
): { verdict: Verdict; weightedScore: number; vetoTriggered: boolean; vetoedDimension: DimensionKey | null } {
  const weights = WEIGHTS[stage]

  // Step 1: weighted score
  const weightedScore = (Object.keys(scores) as DimensionKey[]).reduce(
    (sum, key) => sum + scores[key] * weights[key],
    0
  )

  // Step 2: veto check — any dimension < 3.0
  const vetoedDimension = (Object.keys(scores) as DimensionKey[]).find(
    (key) => scores[key] < 3.0
  ) ?? null
  const vetoTriggered = vetoedDimension !== null

  // Step 3: verdict (stricter of weighted score vs veto)
  let verdict: Verdict
  if (weightedScore < 5.0) {
    verdict = '不建议入职'
  } else if (weightedScore < 7.5 || vetoTriggered) {
    verdict = '谨慎考虑'
  } else {
    verdict = '强烈推荐'
  }

  return { verdict, weightedScore, vetoTriggered, vetoedDimension }
}
