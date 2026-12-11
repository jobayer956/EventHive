import { type Request, type Response } from "express";
import { bookingService } from "./booking.service";
import AppError from "../../utils/AppError";

const createBooking = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  const result = await bookingService.bookEventIntoDB(req.body, req.user.id);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: result,
  });
};

const getUserBookings = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  const result = await bookingService.getUserBookingsFromDB(req.user.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: result,
  });
};

const cancelBooking = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError("Validation Error", 400, [
      {
        field: "id",
        message: "Invalid booking ID",
      },
    ]);
  }

  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  const result = await bookingService.cancelBookingIntoDB(id, req.user.id);

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: result,
  });
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
