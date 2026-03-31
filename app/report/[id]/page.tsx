import { notFound } from 'next/navigation'
import db from '@/lib/db'
import ReportView from '@/components/ReportView'

export default async function ReportPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params

  const { rows } = await db.query(
    'SELECT id, status, company_name, result, error_msg FROM reports WHERE id=$1',
    [id]
  )

  if (rows.length === 0) notFound()

  const report = rows[0]

  if (report.status === 'pending') {
    return (
      <div style={{ maxWidth: 640, margin: '80px auto', textAlign: 'center', color: '#555' }}>
        <p style={{ fontSize: 16 }}>报告生成中，请稍候…</p>
        <p style={{ fontSize: 13, color: '#aaa', marginTop: 8 }}>通常需要 30-60 秒</p>
      </div>
    )
  }

  if (report.status === 'failed') {
    return (
      <div style={{ maxWidth: 640, margin: '80px auto', textAlign: 'center' }}>
        <p style={{ color: '#c00', fontSize: 16 }}>分析失败</p>
        <p style={{ fontSize: 13, color: '#888', marginTop: 8 }}>{report.error_msg}</p>
        <a href="/" style={{ display: 'inline-block', marginTop: 16, color: '#222', fontSize: 14 }}>← 重新分析</a>
      </div>
    )
  }

  return <ReportView report={report.result} companyName={report.company_name} />
}
