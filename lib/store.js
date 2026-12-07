/**
 * Where bookings live.
 *
 * Production: Postgres from DATABASE_URL (Miragano apps get no persistent disk:
 * every deploy is a fresh checkout, and the old and new versions run side by
 * side while one takes over). Tests: the in-memory store, same interface.
 *
 * One row per booking. The fields the worker and webhooks look up by are
 * columns; everything else is one JSON document.
 *
 * Load on the database: the worker asks one indexed question a minute
 * ("anything due?"), and every other query is caused by a customer booking,
 * a payment or a partner callback. Page views and crawlers never reach it.
 */

const LEASE_MS = 5 * 60_000;

function clone(value) {
  return value == null ? value : structuredClone(value);
}

export function createMemoryStore() {
  const rows = new Map();
  const events = new Set();
  let queue = Promise.resolve();
  // Serialise writes so update() behaves like a row lock.
  const locked = (fn) => {
    const run = queue.then(fn, fn);
    queue = run.catch(() => {});
    return run;
  };

  return {
    kind: "memory",
    async init() {},
    async insert(booking) {
      if (rows.has(booking.ref)) throw new Error(`Booking ${booking.ref} exists`);
      rows.set(booking.ref, clone(booking));
      return clone(booking);
    },
    async get(ref) {
      return clone(rows.get(ref)) || null;
    },
    async findBySession(sessionId) {
      for (const row of rows.values()) if (row.stripe?.sessionId === sessionId) return clone(row);
      return null;
    },
    async findByLoad(loadId) {
      for (const row of rows.values()) if (row.cover?.loadId === loadId) return clone(row);
      return null;
    },
    async update(ref, mutate) {
      return locked(async () => {
        const current = rows.get(ref);
        if (!current) return null;
        const next = clone(current);
        const result = await mutate(next);
        if (result === false) return clone(current);
        next.updatedAt = new Date().toISOString();
        rows.set(ref, next);
        return clone(next);
      });
    },
    async claimDue(now = new Date(), limit = 20) {
      return locked(async () => {
        const due = [...rows.values()]
          .filter((r) => r.nextActionAt && new Date(r.nextActionAt) <= now)
          .sort((a, b) => (a.nextActionAt < b.nextActionAt ? -1 : 1))
          .slice(0, limit);
        for (const row of due) row.nextActionAt = new Date(now.getTime() + LEASE_MS).toISOString();
        return due.map((r) => r.ref);
      });
    },
    async markEvent(source, id) {
      const key = `${source}:${id}`;
      if (events.has(key)) return false;
      events.add(key);
      return true;
    },
    async forgetEvent(source, id) {
      events.delete(`${source}:${id}`);
    },
    async close() {},
    _rows: rows,
  };
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sdc_bookings (
  ref TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  stripe_session_id TEXT,
  hb_load_id TEXT,
  next_action_at TIMESTAMPTZ,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sdc_bookings_next_action ON sdc_bookings (next_action_at) WHERE next_action_at IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS sdc_bookings_session ON sdc_bookings (stripe_session_id) WHERE stripe_session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS sdc_bookings_load ON sdc_bookings (hb_load_id) WHERE hb_load_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS sdc_events (
  key TEXT PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

function columns(b) {
  return [b.ref, b.status, b.stripe?.sessionId || null, b.cover?.loadId || null, b.nextActionAt || null, JSON.stringify(b)];
}

/**
 * Postgres store. `pg` is loaded only when DATABASE_URL is set, so the site
 * and its tests run without a database.
 */
export async function createPgStore(databaseUrl) {
  if (/prisma\.io/i.test(databaseUrl)) {
    // Billed per query and shared with live products: never point this app at it.
    throw new Error("DATABASE_URL points at a prisma.io host. Use another Postgres.");
  }
  const { default: pg } = await import("pg");
  let host = "";
  try {
    host = new URL(databaseUrl).hostname;
  } catch {
    /* pg reports a bad URL itself */
  }
  const local = host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "";
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    max: 3,
    idleTimeoutMillis: 30_000,
    ssl: local || /sslmode=disable/.test(databaseUrl) ? false : { rejectUnauthorized: false },
  });

  const one = async (sql, params) => (await pool.query(sql, params)).rows[0]?.data || null;

  return {
    kind: "postgres",
    async init() {
      await pool.query(SCHEMA);
    },
    async insert(booking) {
      await pool.query(
        `INSERT INTO sdc_bookings (ref, status, stripe_session_id, hb_load_id, next_action_at, data) VALUES ($1,$2,$3,$4,$5,$6)`,
        columns(booking)
      );
      return booking;
    },
    get: (ref) => one(`SELECT data FROM sdc_bookings WHERE ref = $1`, [ref]),
    findBySession: (id) => one(`SELECT data FROM sdc_bookings WHERE stripe_session_id = $1`, [id]),
    findByLoad: (id) => one(`SELECT data FROM sdc_bookings WHERE hb_load_id = $1`, [id]),
    async update(ref, mutate) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const row = (await client.query(`SELECT data FROM sdc_bookings WHERE ref = $1 FOR UPDATE`, [ref])).rows[0];
        if (!row) {
          await client.query("ROLLBACK");
          return null;
        }
        const next = row.data;
        const result = await mutate(next);
        if (result === false) {
          await client.query("ROLLBACK");
          return row.data;
        }
        next.updatedAt = new Date().toISOString();
        await client.query(
          `UPDATE sdc_bookings SET status=$2, stripe_session_id=$3, hb_load_id=$4, next_action_at=$5, data=$6, updated_at=now() WHERE ref=$1`,
          columns(next)
        );
        await client.query("COMMIT");
        return next;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    async claimDue(now = new Date(), limit = 20) {
      const lease = new Date(now.getTime() + LEASE_MS).toISOString();
      const { rows } = await pool.query(
        `UPDATE sdc_bookings SET next_action_at = $2::timestamptz,
           data = jsonb_set(data, '{nextActionAt}', to_jsonb($4::text))
         WHERE ref IN (
           SELECT ref FROM sdc_bookings WHERE next_action_at <= $1::timestamptz
           ORDER BY next_action_at LIMIT $3 FOR UPDATE SKIP LOCKED
         ) RETURNING ref`,
        [now.toISOString(), lease, limit, lease]
      );
      return rows.map((r) => r.ref);
    },
    async markEvent(source, id) {
      const { rowCount } = await pool.query(`INSERT INTO sdc_events (key) VALUES ($1) ON CONFLICT DO NOTHING`, [`${source}:${id}`]);
      return rowCount === 1;
    },
    async forgetEvent(source, id) {
      await pool.query(`DELETE FROM sdc_events WHERE key = $1`, [`${source}:${id}`]);
    },
    async close() {
      await pool.end();
    },
  };
}
