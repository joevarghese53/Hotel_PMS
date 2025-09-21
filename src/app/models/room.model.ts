export interface Room {
  id: string;
  number: string;
  type: RoomType;
  floor: number;
  status: RoomStatus;
  amenities: string[];
  basePrice: number;
  maxOccupancy: number;
  size: number; // in square meters
  description?: string;
  images?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface RoomType {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  maxOccupancy: number;
  amenities: string[];
  size: number;
}

export enum RoomStatus {
  AVAILABLE = 'available',
  OCCUPIED = 'occupied',
  OUT_OF_ORDER = 'out_of_order',
  CLEANING = 'cleaning',
  MAINTENANCE = 'maintenance'
}

export interface RoomAvailability {
  roomId: string;
  roomNumber: string;
  roomType: string;
  available: boolean;
  price: number;
  checkIn: Date;
  checkOut: Date;
}

export interface RoomRate {
  id: string;
  roomTypeId: string;
  startDate: Date;
  endDate: Date;
  price: number;
  isWeekend: boolean;
  isHoliday: boolean;
  season: string;
}
