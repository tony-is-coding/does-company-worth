import Redis from 'ioredis'
import crypto from 'crypto'

const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379')

const MAX_PER_DAY = 3

export async function checkRateLimit(ip: string): Promise<{ allowed: boolean; remaining: number }> {
  const key = `rl:${ip}:${new Date().toISOString().slice(0, 10)}`
  try {
    const count = await redis.incr(key)
    if (count === 1) await redis.expire(key, 86400)
    const remaining = Math.max(0, MAX_PER_DAY - count)
    return { allowed: count <= MAX_PER_DAY, remaining }
  } catch (e) {
    // fail-open: Redis failure should not block users
    console.error('[rateLimit] Redis error, failing open:', e)
    return { allowed: true, remaining: -1 }
  }
}

export function verifyHmac(token: string, body: string): boolean {
  const secret = process.env.HMAC_SECRET ?? ''
  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex')
  try {
    return crypto.timingSafeEqual(Buffer.from(token, 'hex'), Buffer.from(expected, 'hex'))
  } catch {
    return false
  }
}
