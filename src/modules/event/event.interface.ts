// Data accepted when creating an event
export interface ICreateEventPayload {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

// Every event field is optional during an update
export type IUpdateEventPayload = Partial<ICreateEventPayload>;

// A row from the events table
export interface IEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string; // PostgreSQL returns NUMERIC values as strings
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

// Single event response with organizer details
export interface IEventWithOrganizer extends IEvent {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}
