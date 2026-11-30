import { Request, Response } from "express";
import * as service from "../auth/service";

export const signup = async (req: Request, res: Response) => {
  const data = await service.signup(req.body);
  res
    .status(201)
    .json({ success: true, message: "User registered successfully", data });
};

export const login = async (req: Request, res: Response) => {
  const data = await service.login(req.body);
  res.status(200).json({ success: true, message: "Login successful", data });
};
