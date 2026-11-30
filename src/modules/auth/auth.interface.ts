export type Role = "attendee" | "organizer";

// signup-এ আসা body
export interface ISignupPayload {
  name: string;
  email: string;
  password: string;
  role?: Role;
}

// login-এ আসা body
export interface ILoginPayload {
  email: string;
  password: string;
}

// database-এর users table-এর একটা row
export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: Role;
  created_at: Date;
  updated_at: Date;
}

// response-এ পাঠানো user (password ছাড়া)
export type IUserResponse = Omit<IUser, "password">;

// JWT-র ভেতরের payload
export interface IJwtPayload {
  id: number;
  role: Role;
}