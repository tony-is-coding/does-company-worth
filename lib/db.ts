import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10, // PgBouncer handles the real pooling; keep this low
})

export default pool
