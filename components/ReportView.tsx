'use client'

import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import type { AnalysisReport } from '@/lib/claude'
import { DIMENSION_LABELS } from '@/lib/weights'

const VERDICT_COLOR: Record<string, string> = {
  '强烈推荐': '#1a7a1a',
  '谨慎考虑': '#b85c00',
  '不建议入职': '#c00',
}

export default function ReportView({ report, companyName }: { report: AnalysisReport; companyName: string }) {
  const radarData = report.dimensions.map((d) => ({
    subject: DIMENSION_LABELS[d.key as keyof typeof DIMENSION_LABELS] ?? d.label,
    score: d.score,
    fullMark: 10,
  }))

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 24 }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{companyName}</h1>
        <div style={{ fontSize: 13, color: '#888' }}>
          信息质量：
          <span style={{ color: report.input_quality === 'high' ? '#2a7a2a' : report.input_quality === 'low' ? '#c00' : '#b85c00' }}>
            {report.input_quality === 'high' ? '充分' : report.input_quality === 'medium' ? '基本够用' : '⚠ 信息不足，以下分析含较多推理'}
          </span>
        </div>
      </div>

      {/* Verdict */}
      <div style={{ border: '1px solid #222', borderRadius: 4, padding: 16, marginBottom: 24 }}>
        <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>综合建议</div>
        <div style={{ fontSize: 22, fontWeight: 700, color: VERDICT_COLOR[report.verdict] }}>{report.verdict}</div>
        <div style={{ fontSize: 13, color: '#555', marginTop: 6 }}>
          加权总分 {report.weighted_score.toFixed(1)} / 10
          {report.veto_triggered && report.veto_dimension && (
            <span style={{ color: '#b85c00', marginLeft: 8 }}>
              ⚠ 一票否决：{DIMENSION_LABELS[report.veto_dimension as keyof typeof DIMENSION_LABELS] ?? report.veto_dimension} 评分过低
            </span>
          )}
        </div>
      </div>

      {/* Radar chart */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>各维度评分</div>
        <ResponsiveContainer width="100%" height={260}>
          <RadarChart data={radarData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
            <Radar dataKey="score" stroke="#222" fill="#222" fillOpacity={0.15} />
            <Tooltip />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Dimension details */}
      <div style={{ marginBottom: 24 }}>
        {report.dimensions.map((d) => (
          <div key={d.key} style={{ padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ width: 120, fontSize: 13 }}>{d.label}</span>
              <div style={{ flex: 1, height: 6, background: '#eee', borderRadius: 3, margin: '0 12px' }}>
                <div style={{ height: 6, background: d.score < 3 ? '#c00' : '#222', borderRadius: 3, width: `${d.score * 10}%` }} />
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, width: 32, textAlign: 'right' }}>{d.score.toFixed(1)}</span>
              {d.inferred && <span style={{ fontSize: 11, color: '#888', marginLeft: 8 }}>[推理]</span>}
            </div>
            <div style={{ fontSize: 12, color: '#666', paddingLeft: 132 }}>{d.evidence}</div>
          </div>
        ))}
      </div>

      {/* Insights */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>隐性洞察</div>
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>企业文化</div>
          <div style={{ fontSize: 14 }}>{report.insights.culture}</div>
        </div>
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>晋升路径</div>
          <div style={{ fontSize: 14 }}>{report.insights.promotion_path}</div>
        </div>
        {report.insights.risks.length > 0 && (
          <div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>风险点</div>
            {report.insights.risks.map((r, i) => (
              <div key={i} style={{ fontSize: 14, padding: '4px 0', color: '#555' }}>→ {r}</div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>入职前建议确认</div>
        {report.actions.map((a, i) => (
          <div key={i} style={{ fontSize: 14, padding: '6px 0', borderBottom: '1px solid #f5f5f5', color: '#444' }}>→ {a}</div>
        ))}
      </div>

      {/* Share */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => navigator.clipboard.writeText(window.location.href)}
          style={{ padding: '10px 20px', background: '#222', color: 'white', border: 'none', borderRadius: 4, fontSize: 14, cursor: 'pointer' }}
        >
          复制分享链接
        </button>
        <a href="/" style={{ padding: '10px 20px', border: '1px solid #ccc', borderRadius: 4, fontSize: 14, color: '#333', textDecoration: 'none' }}>
          分析另一家公司
        </a>
      </div>

      <div style={{ marginTop: 24, fontSize: 12, color: '#aaa' }}>
        本报告为 AI 辅助分析，不构成职业建议，仅供参考。
      </div>
    </div>
  )
}
