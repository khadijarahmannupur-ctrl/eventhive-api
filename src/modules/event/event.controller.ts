import { Request, Response } from "express";
import * as service from "./event.service";
import { parseId } from "../../middleware/validate.middleware";

export const create = async (req: Request, res: Response) => {
  const data = await service.createEvent(req.user!.id, req.body);
  res.status(201).json({ success: true, message: "Event created successfully", data });
};

export const list = async (req: Request, res: Response) => {
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  const data = await service.getEvents(search);
  res.status(200).json({ success: true, message: "Events retrieved successfully", data });
};

export const getOne = async (req: Request, res: Response) => {
  const data = await service.getEventById(parseId(req.params.id));
  res.status(200).json({ success: true, message: "Event retrieved successfully", data });
};

export const update = async (req: Request, res: Response) => {
  const data = await service.updateEvent(parseId(req.params.id), req.user!.id, req.body);
  res.status(200).json({ success: true, message: "Event updated successfully", data });
};

export const remove = async (req: Request, res: Response) => {
  await service.deleteEvent(parseId(req.params.id), req.user!.id);
  res.status(200).json({ success: true, message: "Event deleted successfully", data: null });
};