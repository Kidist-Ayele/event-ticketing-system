export type Role = 'attendee' | 'organizer' | 'staff';

export type EventStatus = 'draft' | 'published';

export type OrderStatus = 'paid' | 'failed';

export type TicketStatus = 'valid' | 'checked_in' | 'cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface EventItem {
  id: string;
  organizer_id: string;
  title: string;
  description: string;
  category: string;
  venue: string;
  poster_url: string;
  starts_at: string;
  price_cents: number;
  currency: string;
  capacity: number;
  sold_count: number;
  remaining: number;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface EventWithStats extends EventItem {
  checked_in_count: number;
  revenue_cents: number;
}

export interface OrganizerEventDetail extends EventWithStats {
  assigned_staff: User[];
}

export interface Order {
  id: string;
  event_id: string;
  attendee_id: string;
  quantity: number;
  unit_price_cents: number;
  total_cents: number;
  status: OrderStatus;
  failure_reason?: string;
  created_at: string;
}

export interface OrderWithEvent extends Order {
  event_title: string;
  event_venue: string;
  event_starts_at: string;
  currency: string;
}

export interface Ticket {
  id: string;
  order_id: string;
  event_id: string;
  attendee_id: string;
  code: string;
  status: TicketStatus;
  checked_in_at?: string;
  created_at: string;
}

export interface TicketWithEvent extends Ticket {
  event_title: string;
  event_category: string;
  event_venue: string;
  event_poster_url: string;
  event_starts_at: string;
  currency: string;
  unit_price_cents: number;
}

export interface PurchaseResponse {
  order: Order;
  tickets: Ticket[];
  replayed: boolean;
}

export interface StaffEvent {
  id: string;
  title: string;
  category: string;
  venue: string;
  poster_url: string;
  starts_at: string;
  capacity: number;
  sold_count: number;
  checked_in_count: number;
  status: EventStatus;
}

export interface CheckInOutcome {
  decision: 'admitted' | 'refused';
  reason: string;
  message: string;
  code: string;
  ticket_id?: string;
  attendee_name?: string;
  checked_in_at?: string;
  checked_in_by_name?: string;
}

export interface CheckInLog {
  id: string;
  event_id: string;
  staff_id: string;
  staff_name: string;
  ticket_id?: string;
  attempted_code: string;
  result: 'admitted' | 'refused';
  reason: string;
  created_at: string;
}
