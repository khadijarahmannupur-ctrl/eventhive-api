export type Role = "attendee" | "organizer";

// Data accepted during signup
export interface ISignupPayload {
  name: string;
  email: string;
  password: string;
  role?: Role;
}

// Data accepted during login
export interface ILoginPayload {
  email: string;
  password: string;
}

// A row from the users table
export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: Role;
  created_at: Date;
  updated_at: Date;
}

// Safe user data returned without the password
export type IUserResponse = Omit<IUser, "password">;

// Data stored in the JWT
export interface IJwtPayload {
  id: number;
  role: Role;
}
