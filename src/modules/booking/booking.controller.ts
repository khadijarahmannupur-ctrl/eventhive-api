import { Request, Response } from "express";
import * as service from "./booking.service";
import { parseId } from "../../middleware/validate.middleware";

export const create = async (req: Request, res: Response) => {
  const data = await service.createBooking(req.user!.id, req.body);
  res.status(201).json({ success: true, message: "Tickets booked successfully", data });
};

export const mine = async (req: Request, res: Response) => {
  const data = await service.getMyBookings(req.user!.id);
  res.status(200).json({ success: true, message: "Bookings retrieved successfully", data });
};

export const cancel = async (req: Request, res: Response) => {
  const data = await service.cancelBooking(parseId(req.params.id), req.user!.id);
  res.status(200).json({ success: true, message: "Booking cancelled successfully", data });
};