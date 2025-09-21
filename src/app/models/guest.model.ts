export interface Guest {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth?: Date;
  nationality?: string;
  address: Address;
  preferences: GuestPreferences;
  loyaltyTier: LoyaltyTier;
  totalStays: number;
  totalSpent: number;
  lastVisit?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

export interface GuestPreferences {
  roomType?: string;
  floor?: number;
  smoking: boolean;
  specialRequests?: string;
  dietaryRestrictions?: string[];
}

export enum LoyaltyTier {
  BRONZE = 'bronze',
  SILVER = 'silver',
  GOLD = 'gold',
  PLATINUM = 'platinum'
}

export interface GuestHistory {
  guestId: string;
  reservations: any[]; // Will be ReservationSummary from reservation.model.ts
  totalStays: number;
  totalNights: number;
  totalSpent: number;
  averageRating: number;
  lastVisit: Date;
}
