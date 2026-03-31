import { describe, it, expect } from 'vitest'
import { verifyHmac } from '../lib/rateLimit'
import crypto from 'crypto'

describe('rateLimit', () => {
  describe('verifyHmac', () => {
    it('returns true for valid HMAC', () => {
      const secret = 'test-secret-32-characters-long'
      const body = JSON.stringify({ test: 'data' })
      const token = crypto.createHmac('sha256', secret).update(body).digest('hex')

      const originalSecret = process.env.HMAC_SECRET
      process.env.HMAC_SECRET = secret

      const result = verifyHmac(token, body)

      process.env.HMAC_SECRET = originalSecret

      expect(result).toBe(true)
    })

    it('returns false for invalid HMAC', () => {
      const result = verifyHmac('invalid-token', '{"test":"data"}')
      expect(result).toBe(false)
    })

    it('returns false for wrong body', () => {
      const secret = 'test-secret-32-characters-long'
      const body = '{"test":"data"}'
      const token = crypto.createHmac('sha256', secret).update('{"different":"body"}').digest('hex')

      const originalSecret = process.env.HMAC_SECRET
      process.env.HMAC_SECRET = secret

      const result = verifyHmac(token, body)

      process.env.HMAC_SECRET = originalSecret

      expect(result).toBe(false)
    })

    it('returns false when secret is empty', () => {
      const originalSecret = process.env.HMAC_SECRET
      process.env.HMAC_SECRET = ''

      const result = verifyHmac('sometoken', '{"test":"data"}')

      process.env.HMAC_SECRET = originalSecret

      expect(result).toBe(false)
    })
  })

  // Note: checkRateLimit tests require integration testing with real Redis
  // The function uses a Redis connection created at module load time which
  // cannot be easily mocked. Integration tests should verify:
  // 1. Rate limiting works correctly
  // 2. Fail-open behavior when Redis is unavailable
  // 3. Correct key format with date
  // 4. Expiry is set on first request
})