import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { IEvent } from "./event.interface";

const createEventIntoDB = async (payload: IEvent, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const errors: { field: string; message: string }[] = [];

  if (typeof title !== "string" || !title.trim()) {
    errors.push({
      field: "title",
      message: "Title is required",
    });
  }

  if (typeof description !== "string" || !description.trim()) {
    errors.push({
      field: "description",
      message: "Description is required",
    });
  }

  if (typeof category !== "string" || !category.trim()) {
    errors.push({
      field: "category",
      message: "Category is required",
    });
  }

  if (
    typeof date !== "string" ||
    !date.trim() ||
    Number.isNaN(Date.parse(date))
  ) {
    errors.push({
      field: "date",
      message: "Valid date is required",
    });
  }

  if (typeof location !== "string" || !location.trim()) {
    errors.push({
      field: "location",
      message: "Location is required",
    });
  }

  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    errors.push({
      field: "total_seats",
      message: "Total seats must be greater than 0",
    });
  }

  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0 ||
    !/^\d+(\.\d{1,2})?$/.test(String(price))
  ) {
    errors.push({
      field: "price",
      message:
        "Price must be a non-negative number with at most 2 decimal places",
    });
  }

  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  const result = await pool.query(
    `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *
    `,
    [
      title.trim(),
      description.trim(),
      category.trim(),
      date,
      location.trim(),
      total_seats,
      price,
      organizerId,
    ],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  if (search === undefined) {
    const result = await pool.query(
      `SELECT * FROM events ORDER BY created_at DESC`,
    );

    return result.rows;
  }

  const result = await pool.query(
    `
    SELECT * FROM events
    WHERE title ILIKE $1 OR description ILIKE $1
    ORDER BY created_at DESC
    `,
    [`%${search}%`],
  );

  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `
    SELECT
      e.*,
      json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email
      ) AS organizer
    FROM events e
    JOIN users u ON e.organizer_id = u.id
    WHERE e.id = $1
    `,
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }

  return result.rows[0];
};

const updateEventIntoDB = async (
  id: number,
  organizerId: number,
  payload: unknown,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const event = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );

    if (event.rowCount === 0) {
      throw new AppError("Event not found", 404);
    }

    if (event.rows[0].organizer_id !== organizerId) {
      throw new AppError("Forbidden", 403);
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ] as const;

    if (
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    ) {
      throw new AppError("Validation Error", 400);
    }

    const data = payload as Record<string, unknown>;
    const keys = Object.keys(data);
    const errors: { field: string; message: string }[] = [];

    if (keys.length === 0) {
      throw new AppError("Validation Error", 400);
    }

    for (const key of keys) {
      if (!allowedFields.some((field) => field === key)) {
        errors.push({
          field: key,
          message: "Field cannot be updated",
        });
        continue;
      }

      const value = data[key];

      if (
        ["title", "description", "category", "location"].includes(key) &&
        (typeof value !== "string" || !value.trim())
      ) {
        errors.push({
          field: key,
          message: `${key} is required`,
        });
      }

      if (
        key === "date" &&
        (typeof value !== "string" ||
          !value.trim() ||
          Number.isNaN(Date.parse(value)))
      ) {
        errors.push({
          field: "date",
          message: "Valid date is required",
        });
      }

      if (
        key === "total_seats" &&
        (typeof value !== "number" || !Number.isInteger(value) || value <= 0)
      ) {
        errors.push({
          field: "total_seats",
          message: "Total seats must be greater than 0",
        });
      }

      if (
        key === "price" &&
        (typeof value !== "number" ||
          !Number.isFinite(value) ||
          value < 0 ||
          !/^\d+(\.\d{1,2})?$/.test(String(value)))
      ) {
        errors.push({
          field: "price",
          message:
            "Price must be a non-negative number with at most 2 decimal places",
        });
      }
    }

    if (errors.length > 0) {
      throw new AppError("Validation Error", 400, errors);
    }

    if (data.total_seats !== undefined) {
      const soldResult = await client.query(
        `
        SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
        `,
        [id],
      );

      const sold = Number(soldResult.rows[0].sold);
      const newTotal = data.total_seats as number;

      if (newTotal < sold) {
        throw new AppError(
          "Total seats cannot be less than confirmed tickets sold",
          400,
        );
      }

      data.available_seats = newTotal - sold;
    }

    const updateFields = allowedFields.filter(
      (field) => data[field] !== undefined,
    );

    const fields: string[] = [];
    const values: unknown[] = [];

    for (const field of updateFields) {
      values.push(data[field]);
      fields.push(`${field} = $${values.length}`);
    }

    if (data.available_seats !== undefined) {
      values.push(data.available_seats);
      fields.push(`available_seats = $${values.length}`);
    }

    values.push(id);

    const result = await client.query(
      `
      UPDATE events
      SET ${fields.join(", ")}, updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING *
      `,
      values,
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

const deleteEventFromDB = async (id: number, organizerId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const event = await client.query(
      `
      SELECT id, organizer_id
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [id],
    );

    if (event.rowCount === 0) {
      throw new AppError("Event not found", 404);
    }

    if (event.rows[0].organizer_id !== organizerId) {
      throw new AppError("Forbidden", 403);
    }

    const bookings = await client.query(
      `
      SELECT id
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      LIMIT 1
      `,
      [id],
    );

    if ((bookings.rowCount ?? 0) > 0) {
      throw new AppError("Cannot delete event with confirmed bookings", 400);
    }

    await client.query(
      `
      DELETE FROM events
      WHERE id = $1
      `,
      [id],
    );

    await client.query("COMMIT");

    return null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
