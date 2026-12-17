// Vercel serverless function: the only code that talks to the Neon database
const { neon } = require('@neondatabase/serverless');

const FIELDS = ['load_no', 'carrier_name', 'driver_phone', 'equipment', 'origin',
                'destination', 'pickup_date', 'rate', 'miles', 'status'];

module.exports = async function handler(req, res) {
  const reply = (code, data) => res.status(code).json(data);

  try {
    const sql = neon(process.env.DATABASE_URL);
    const action = req.query.action;

    // READ
    if (action === 'read') {
      const rows = await sql.query(
        `SELECT id, load_no, carrier_name, driver_phone, equipment, origin, destination,
                pickup_date::text AS pickup_date, rate, miles, status
         FROM loads ORDER BY id DESC`);
      return reply(200, { data: rows });
    }

    if (req.method !== 'POST') return reply(405, { message: 'Invalid request' });
    const body = req.body || {};
    const id = parseInt(body.id, 10) || 0;

    // DELETE
    if (action === 'delete') {
      await sql.query('DELETE FROM loads WHERE id = $1', [id]);
      return reply(200, { message: 'Load deleted' });
    }

    if (action !== 'create' && action !== 'update') {
      return reply(400, { message: 'Unknown action' });
    }

    // Validation
    const values = FIELDS.map(f => String(body[f] ?? '').trim());
    const empty = values.indexOf('');
    if (empty !== -1) {
      return reply(422, { message: 'Please fill in: ' + FIELDS[empty].replace('_', ' ') });
    }
    if (!(Number(body.rate) > 0)) return reply(422, { message: 'Rate must be more than 0' });
    if (!/^[1-9]\d*$/.test(body.miles)) {
      return reply(422, { message: 'Miles must be a whole number above 0' });
    }

    // CREATE
    if (action === 'create') {
      const marks = FIELDS.map((_, i) => '$' + (i + 1)).join(',');
      await sql.query(`INSERT INTO loads (${FIELDS.join(',')}) VALUES (${marks})`, values);
      return reply(200, { message: 'Load added' });
    }

    // UPDATE
    const set = FIELDS.map((f, i) => `${f} = $${i + 1}`).join(', ');
    await sql.query(`UPDATE loads SET ${set} WHERE id = $11`, [...values, id]);
    return reply(200, { message: 'Load updated' });
  } catch (error) {
    if (error.code === '23505') return reply(409, { message: 'Load number already exists' });
    console.error(error);
    return reply(500, { message: 'Database error. Check DATABASE_URL and run schema.sql.' });
  }
};
