'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Generate HMAC-SHA256 token for API authentication
 *
 * SECURITY LIMITATION: This uses NEXT_PUBLIC_HMAC_SECRET which is visible in the browser.
 * This provides minimal security — it prevents casual API abuse but cannot prevent
 * determined attackers from generating valid tokens. Real security is provided by:
 * 1. Server-side IP-based rate limiting (see lib/rateLimit.ts)
 * 2. The analysis itself requires a real Claude API call (cost barrier)
 *
 * If you need stronger authentication, implement server-side session management
 * and generate tokens server-side instead of exposing the secret to the client.
 */
async function generateHmac(secret: string, body: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(body))
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('')
}

const CAREER_STAGES = [
  { value: 'junior', label: '新人成长型（0-3年）' },
  { value: 'mid', label: '稳定上升型（3-8年）' },
  { value: 'senior', label: '行业沉淀型（8年以上）' },
]

export default function InputForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    companyName: '',
    careerStage: 'mid',
    jd: '',
    reviews: '',
    other: '',
  })

  const jdValid = form.jd.length >= 100

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!jdValid) return
    setLoading(true)
    setError('')
    setProgress('正在连接分析引擎…')

    const body = JSON.stringify(form)
    const token = await generateHmac(process.env.NEXT_PUBLIC_HMAC_SECRET ?? '', body)

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-hmac-token': token },
        body,
      })

      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `HTTP ${res.status}`)
      }

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let reportId = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)

        if (chunk.includes('__UUID__')) {
          reportId = chunk.match(/__UUID__([a-f0-9-]+)/)?.[1] ?? ''
          setProgress('分析进行中，请稍候…')
        } else if (chunk.includes('__REPORT__')) {
          setProgress('分析完成，跳转中…')
          router.push(`/report/${reportId}`)
          return
        } else if (chunk.includes('__ERROR__')) {
          throw new Error(chunk.replace('__ERROR__', '').trim())
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '分析失败，请重试')
      setLoading(false)
      setProgress('')
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 640, margin: '0 auto', padding: 24 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>这家公司值得去吗？</h1>
      <p style={{ color: '#666', marginBottom: 24, fontSize: 14 }}>
        把你找到的信息粘贴进来，AI 帮你整合成决策报告
      </p>

      <label style={labelStyle}>公司名称</label>
      <input
        style={inputStyle}
        value={form.companyName}
        onChange={(e) => setForm({ ...form, companyName: e.target.value })}
        placeholder="例：字节跳动"
        required
      />

      <label style={labelStyle}>我的职业阶段</label>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {CAREER_STAGES.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setForm({ ...form, careerStage: s.value })}
            style={{
              padding: '6px 12px',
              borderRadius: 4,
              border: '1px solid #ccc',
              background: form.careerStage === s.value ? '#222' : 'white',
              color: form.careerStage === s.value ? 'white' : '#333',
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <label style={labelStyle}>
        岗位 JD <span style={{ color: '#e00' }}>*</span>
        <span style={{ color: form.jd.length >= 100 ? '#2a7a2a' : '#999', marginLeft: 8, fontWeight: 400 }}>
          {form.jd.length}/100 字最低要求
        </span>
      </label>
      <textarea
        style={{ ...inputStyle, minHeight: 120 }}
        value={form.jd}
        onChange={(e) => setForm({ ...form, jd: e.target.value })}
        placeholder="从 Boss直聘、拉勾、猎聘等复制岗位描述…"
        required
      />

      <label style={labelStyle}>员工评价（可选）</label>
      <textarea
        style={{ ...inputStyle, minHeight: 80 }}
        value={form.reviews}
        onChange={(e) => setForm({ ...form, reviews: e.target.value })}
        placeholder="从脉脉、看准网、知乎等复制员工评价…"
      />

      <label style={labelStyle}>其他信息（可选）</label>
      <textarea
        style={{ ...inputStyle, minHeight: 60 }}
        value={form.other}
        onChange={(e) => setForm({ ...form, other: e.target.value })}
        placeholder="新闻报道、融资信息、工商数据等…"
      />

      {error && (
        <div style={{ color: '#c00', background: '#fff0f0', padding: '10px 14px', borderRadius: 4, marginBottom: 16, fontSize: 14 }}>
          {error}
          <button type="button" onClick={() => setError('')} style={{ marginLeft: 12, color: '#c00', background: 'none', border: 'none', cursor: 'pointer' }}>
            重试
          </button>
        </div>
      )}

      {loading && progress && (
        <div style={{ color: '#555', fontSize: 14, marginBottom: 16 }}>{progress}</div>
      )}

      <button
        type="submit"
        disabled={loading || !jdValid || !form.companyName}
        style={{
          background: loading || !jdValid || !form.companyName ? '#ccc' : '#222',
          color: 'white',
          border: 'none',
          borderRadius: 4,
          padding: '12px 24px',
          fontSize: 15,
          cursor: loading || !jdValid || !form.companyName ? 'not-allowed' : 'pointer',
          width: '100%',
        }}
      >
        {loading ? '分析中…' : '开始分析 →'}
      </button>
    </form>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  color: '#888',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  marginBottom: 6,
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  border: '1px solid #ccc',
  borderRadius: 4,
  padding: '10px 12px',
  fontSize: 14,
  marginBottom: 16,
  boxSizing: 'border-box',
  fontFamily: 'inherit',
  resize: 'vertical',
}
