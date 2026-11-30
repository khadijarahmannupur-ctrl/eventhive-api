// event create-এর body
export interface ICreateEventPayload {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

// event update-এর body (সব ফিল্ড optional)
export type IUpdateEventPayload = Partial<ICreateEventPayload>;

// database-এর events table-এর একটা row
export interface IEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string; // NUMERIC pg থেকে string হয়ে আসে
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

// GET /events/:id এর response
export interface IEventWithOrganizer extends IEvent {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}