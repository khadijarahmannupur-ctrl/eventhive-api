import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

export const createEvent = async (organizerId: number, b: any) => {
  const { rows } = await pool.query(
    `INSERT INTO events (title, description, category, date, location,
                         total_seats, available_seats, price, organizer_id)
     VALUES ($1,$2,$3,$4,$5,$6,$6,$7,$8) RETURNING *`,
    [b.title, b.description, b.category, b.date, b.location, b.total_seats, b.price, organizerId]
  );
  return rows[0];
};

export const getEvents = async (search?: string) => {
  if (search && search.trim()) {
    const { rows } = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE '%' || $1 || '%' OR description ILIKE '%' || $1 || '%'
       ORDER BY created_at DESC`,
      [search.trim()]
    );
    return rows;
  }
  const { rows } = await pool.query("SELECT * FROM events ORDER BY created_at DESC");
  return rows;
};

export const getEventById = async (id: number) => {
  const { rows } = await pool.query(
    `SELECT e.*, u.id AS o_id, u.name AS o_name, u.email AS o_email
     FROM events e JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  if (!rows.length) throw new AppError(404, "Event not found");
  const { o_id, o_name, o_email, ...event } = rows[0];
  // spec-এর key order মেলাতে organizer কে organizer_id এর পরে বসানো
  const { created_at, updated_at, ...rest } = event;
  return { ...rest, organizer: { id: o_id, name: o_name, email: o_email }, created_at, updated_at };
};

export const updateEvent = async (id: number, userId: number, body: any) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query("SELECT * FROM events WHERE id = $1 FOR UPDATE", [id]);
    if (!found.rows.length) throw new AppError(404, "Event not found");
    const event = found.rows[0];
    if (event.organizer_id !== userId) throw new AppError(403, "You can only update your own events");

    const sets: string[] = [];
    const values: any[] = [];
    const push = (col: string, val: any) => {
      values.push(val);
      sets.push(`${col} = $${values.length}`);
    };

    for (const key of ["title", "description", "category", "date", "location", "price"]) {
      if (body[key] !== undefined) push(key, body[key]);
    }

    if (body.total_seats !== undefined) {
      const sold = await client.query(
        `SELECT COALESCE(SUM(tickets_booked),0)::int AS sold
         FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );
      const newAvailable = body.total_seats - sold.rows[0].sold;
      if (newAvailable < 0) {
        throw new AppError(400, "total_seats cannot be lower than the tickets already sold");
      }
      push("total_seats", body.total_seats);
      push("available_seats", newAvailable);
    }

    values.push(id);
    const { rows } = await client.query(
      `UPDATE events SET ${sets.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length} RETURNING *`,
      values
    );
    await client.query("COMMIT");
    return rows[0];
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
};

export const deleteEvent = async (id: number, userId: number) => {
  const found = await pool.query("SELECT organizer_id FROM events WHERE id = $1", [id]);
  if (!found.rows.length) throw new AppError(404, "Event not found");
  if (found.rows[0].organizer_id !== userId) throw new AppError(403, "You can only delete your own events");

  const confirmed = await pool.query(
    "SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
    [id]
  );
  if (confirmed.rows.length) throw new AppError(400, "Cannot delete an event that has confirmed bookings");

  await pool.query("DELETE FROM events WHERE id = $1", [id]);
};