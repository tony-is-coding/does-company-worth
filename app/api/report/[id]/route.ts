import { NextRequest } from 'next/server'
import db from '@/lib/db'

export async function GET(_req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params

  const { rows } = await db.query(
    'SELECT id, status, company_name, career_stage, result, error_msg, created_at FROM reports WHERE id=$1',
    [id]
  )

  if (rows.length === 0) {
    return new Response('Not Found', { status: 404 })
  }

  const report = rows[0]

  if (report.status === 'pending') {
    return new Response(JSON.stringify({ status: 'pending' }), {
      status: 202,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (report.status === 'failed') {
    return new Response(
      JSON.stringify({ status: 'failed', error: report.error_msg }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  }

  return new Response(JSON.stringify({ status: 'done', data: report.result }), {
    headers: { 'Content-Type': 'application/json' },
  })
}
