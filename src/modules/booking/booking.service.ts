import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

export const createBooking = async (userId: number, b: { event_id: number; tickets_booked: number }) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Lock the event row so concurrent requests cannot overbook seats.
    const found = await client.query("SELECT * FROM events WHERE id = $1 FOR UPDATE", [b.event_id]);
    if (!found.rows.length) throw new AppError(404, "Event not found");
    const event = found.rows[0];

    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }
    if (new Date(event.date).getTime() < Date.now()) {
      throw new AppError(400, "This event has already passed");
    }
    if (event.available_seats < b.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // Calculate with cents to avoid floating-point rounding errors.
    const totalPrice = ((Math.round(Number(event.price) * 100) * b.tickets_booked) / 100).toFixed(2);

    await client.query(
      "UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2",
      [b.tickets_booked, event.id]
    );
    const { rows } = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1,$2,$3,$4,'confirmed') RETURNING *`,
      [event.id, userId, b.tickets_booked, totalPrice]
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

export const getMyBookings = async (userId: number) => {
  const { rows } = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS e_id, e.title AS e_title, e.date AS e_date, e.location AS e_location
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId]
  );
  return rows.map((r) => ({
    id: r.id,
    event: { id: r.e_id, title: r.e_title, date: r.e_date, location: r.e_location },
    tickets_booked: r.tickets_booked,
    total_price: r.total_price,
    status: r.status,
    created_at: r.created_at,
  }));
};

export const cancelBooking = async (id: number, userId: number) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query("SELECT * FROM bookings WHERE id = $1 FOR UPDATE", [id]);
    if (!found.rows.length) throw new AppError(404, "Booking not found");
    const booking = found.rows[0];
    if (booking.attendee_id !== userId) throw new AppError(403, "You can only cancel your own bookings");
    if (booking.status === "cancelled") throw new AppError(409, "Booking is already cancelled");

    const ev = await client.query("SELECT date FROM events WHERE id = $1 FOR UPDATE", [booking.event_id]);
    if (new Date(ev.rows[0].date).getTime() < Date.now()) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    const { rows } = await client.query(
      "UPDATE bookings SET status = 'cancelled', updated_at = NOW() WHERE id = $1 RETURNING *",
      [id]
    );
    await client.query(
      "UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2",
      [booking.tickets_booked, booking.event_id]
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
