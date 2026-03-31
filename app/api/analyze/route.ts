import { NextRequest } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { checkRateLimit, verifyHmac } from '@/lib/rateLimit'
import { analyzeCompany } from '@/lib/claude'
import db from '@/lib/db'
import { z } from 'zod'

const BodySchema = z.object({
  companyName: z.string().min(1).max(100),
  careerStage: z.enum(['junior', 'mid', 'senior']),
  jd: z.string().min(100, 'JD 至少需要 100 字'),
  reviews: z.string().default(''),
  other: z.string().default(''),
})

export async function POST(req: NextRequest) {
  // HMAC verification
  const token = req.headers.get('x-hmac-token') ?? ''
  const rawBody = await req.text()
  if (!verifyHmac(token, rawBody)) {
    return new Response('Unauthorized', { status: 401 })
  }

  // Rate limiting
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown'
  const { allowed } = await checkRateLimit(ip)
  if (!allowed) {
    return new Response('Too Many Requests', { status: 429 })
  }

  // Input validation
  const parsed = BodySchema.safeParse(JSON.parse(rawBody))
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const { companyName, careerStage, jd, reviews, other } = parsed.data
  const id = uuidv4()

  // Write pending record
  await db.query(
    'INSERT INTO reports (id, status, career_stage, company_name) VALUES ($1, $2, $3, $4)',
    [id, 'pending', careerStage, companyName]
  )

  // Stream response
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      // Send UUID as first chunk so frontend can show share link immediately
      controller.enqueue(encoder.encode(`__UUID__${id}\n`))

      try {
        for await (const chunk of analyzeCompany({ companyName, careerStage, jd, reviews, other })) {
          if (typeof chunk === 'object' && chunk.type === 'report') {
            // Final validated report — persist to DB
            await db.query(
              'UPDATE reports SET status=$1, result=$2 WHERE id=$3',
              ['done', JSON.stringify(chunk.data), id]
            )
            // Also send the report as JSON string for SSE clients expecting string chunks
            controller.enqueue(encoder.encode(`\n__REPORT__${JSON.stringify(chunk.data)}`))
          } else if (typeof chunk === 'string') {
            controller.enqueue(encoder.encode(chunk))
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        await db.query(
          'UPDATE reports SET status=$1, error_msg=$2 WHERE id=$3',
          ['failed', msg, id]
        )
        controller.enqueue(encoder.encode(`\n__ERROR__${msg}`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
