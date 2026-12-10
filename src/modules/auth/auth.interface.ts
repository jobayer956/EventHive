export type UserRole = "attendee" | "organizer";

export interface ISignup {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface ILogin {
  email: string;
  password: string;
}

export interface IUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}
