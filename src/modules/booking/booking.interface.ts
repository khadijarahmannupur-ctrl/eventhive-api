export type BookingStatus = "confirmed" | "cancelled";

// Data accepted when creating a booking
export interface ICreateBookingPayload {
  event_id: number;
  tickets_booked: number;
}

// A row from the bookings table
export interface IBooking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string; // PostgreSQL returns NUMERIC values as strings
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

// A booking item with its event summary
export interface IBookingWithEvent {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}
