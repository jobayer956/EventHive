import { type Request, type Response } from "express";
import { eventService } from "./event.service";
import AppError from "../../utils/AppError";

const createEvent = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  const result = await eventService.createEventIntoDB(req.body, req.user.id);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: result,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = req.query.search;

  if (search !== undefined && typeof search !== "string") {
    throw new AppError("Validation Error", 400, [
      {
        field: "search",
        message: "Search must be a string",
      },
    ]);
  }

  const result = await eventService.getAllEventsFromDB(search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: result,
  });
};

const getSingleEvent = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError("Validation Error", 400, [
      {
        field: "id",
        message: "Invalid event ID",
      },
    ]);
  }

  const result = await eventService.getSingleEventFromDB(id);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: result,
  });
};

const updateEvent = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError("Validation Error", 400, [
      {
        field: "id",
        message: "Invalid event ID",
      },
    ]);
  }

  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  const result = await eventService.updateEventIntoDB(
    id,
    req.user.id,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: result,
  });
};

const deleteEvent = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError("Validation Error", 400, [
      {
        field: "id",
        message: "Invalid event ID",
      },
    ]);
  }

  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  await eventService.deleteEventFromDB(id, req.user.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
