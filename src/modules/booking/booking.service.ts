import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { IBooking } from "./booking.interface";

const bookEventIntoDB = async (payload: IBooking, attendeeId: number) => {
  const { event_id, tickets_booked } = payload;

  const errors: { field: string; message: string }[] = [];

  if (!Number.isSafeInteger(event_id) || event_id <= 0) {
    errors.push({
      field: "event_id",
      message: "Valid event ID is required",
    });
  }

  if (!Number.isSafeInteger(tickets_booked) || tickets_booked <= 0) {
    errors.push({
      field: "tickets_booked",
      message: "Must be at least 1",
    });
  }

  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const event = await client.query(
      `
      SELECT *
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [event_id],
    );

    if (event.rowCount === 0) {
      throw new AppError("Event not found", 404);
    }

    const eventData = event.rows[0];

    if (eventData.organizer_id === attendeeId) {
      throw new AppError("Organizers cannot book their own events", 403);
    }

    if (new Date(eventData.date).getTime() <= Date.now()) {
      throw new AppError("Event has already passed", 400);
    }

    if (eventData.available_seats < tickets_booked) {
      throw new AppError("Insufficient available seats for this event", 400);
    }

    const booking = await client.query(
      `
  INSERT INTO bookings (
    event_id,
    attendee_id,
    tickets_booked,
    total_price,
    status
  )
  VALUES (
    $1,
    $2,
    $3,
    $3::integer * $4::numeric,
    'confirmed'
  )
  RETURNING *
  `,
      [event_id, attendeeId, tickets_booked, eventData.price],
    );

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats - $1,
          updated_at = NOW()
      WHERE id = $2
      `,
      [tickets_booked, event_id],
    );

    await client.query("COMMIT");

    return booking.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsFromDB = async (attendeeId: number) => {
  const result = await pool.query(
    `
    SELECT
      b.id,
      json_build_object(
        'id', e.id,
        'title', e.title,
        'date', e.date,
        'location', e.location
      ) AS event,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at
    FROM bookings b
    JOIN events e ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `,
    [attendeeId],
  );

  return result.rows;
};

const cancelBookingIntoDB = async (id: number, attendeeId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingBooking = await client.query(
      `
      SELECT id, event_id, attendee_id
      FROM bookings
      WHERE id = $1
      `,
      [id],
    );

    if (existingBooking.rowCount === 0) {
      throw new AppError("Booking not found", 404);
    }

    if (existingBooking.rows[0].attendee_id !== attendeeId) {
      throw new AppError("Forbidden", 403);
    }

    const eventId = existingBooking.rows[0].event_id;

    const event = await client.query(
      `
      SELECT id, date
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [eventId],
    );

    if (event.rowCount === 0) {
      throw new AppError("Booking not found", 404);
    }

    const booking = await client.query(
      `
      SELECT *
      FROM bookings
      WHERE id = $1
      FOR UPDATE
      `,
      [id],
    );

    if (booking.rowCount === 0) {
      throw new AppError("Booking not found", 404);
    }

    const bookingData = booking.rows[0];

    if (bookingData.attendee_id !== attendeeId) {
      throw new AppError("Forbidden", 403);
    }

    if (bookingData.status === "cancelled") {
      throw new AppError("Booking already cancelled", 409);
    }

    if (new Date(event.rows[0].date).getTime() <= Date.now()) {
      throw new AppError(
        "Cannot cancel booking after the event has started",
        400,
      );
    }

    const result = await client.query(
      `
      UPDATE bookings
      SET status = 'cancelled',
          updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id],
    );

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1,
          updated_at = NOW()
      WHERE id = $2
      `,
      [bookingData.tickets_booked, eventId],
    );

    await client.query("COMMIT");

    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  bookEventIntoDB,
  getUserBookingsFromDB,
  cancelBookingIntoDB,
};
