export interface Reservation {
  id: string;
  guestId: string;
  roomId: string;
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children: number;
  status: ReservationStatus;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  specialRequests?: string;
  source: ReservationSource;
  confirmationNumber: string;
  createdAt: Date;
  updatedAt: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
}

export enum ReservationStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CHECKED_IN = 'checked_in',
  CHECKED_OUT = 'checked_out',
  CANCELLED = 'cancelled',
  NO_SHOW = 'no_show'
}

export enum ReservationSource {
  DIRECT = 'direct',
  ONLINE = 'online',
  PHONE = 'phone',
  WALK_IN = 'walk_in',
  OTA = 'ota' // Online Travel Agency
}

export interface ReservationRequest {
  guestId: string;
  roomTypeId: string;
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children: number;
  specialRequests?: string;
  source: ReservationSource;
}

export interface AvailabilityRequest {
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children: number;
  roomTypeId?: string;
}

export interface ReservationSummary {
  id: string;
  guestName: string;
  roomNumber: string;
  checkIn: Date;
  checkOut: Date;
  status: ReservationStatus;
  totalAmount: number;
  confirmationNumber: string;
}
