export type BookingStatus = "confirmed" | "cancelled";

// booking create-এর body
export interface ICreateBookingPayload {
  event_id: number;
  tickets_booked: number;
}

// database-এর bookings table-এর একটা row
export interface IBooking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string; // NUMERIC তাই string
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

// GET /bookings এর প্রতিটা item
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