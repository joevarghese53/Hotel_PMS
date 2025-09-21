import { Injectable, signal } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { Room, RoomType, RoomStatus, RoomAvailability, RoomRate, AvailabilityRequest } from '../models';
import { StorageService } from './storage.service';

@Injectable({
  providedIn: 'root'
})
export class RoomService {
  private roomsSubject = new BehaviorSubject<Room[]>([]);
  private roomTypesSubject = new BehaviorSubject<RoomType[]>([]);
  private roomRatesSubject = new BehaviorSubject<RoomRate[]>([]);

  public rooms$ = this.roomsSubject.asObservable();
  public roomTypes$ = this.roomTypesSubject.asObservable();
  public roomRates$ = this.roomRatesSubject.asObservable();

  // Signals for reactive state
  public rooms = signal<Room[]>([]);
  public roomTypes = signal<RoomType[]>([]);
  public roomRates = signal<RoomRate[]>([]);

  constructor(private storageService: StorageService) {
    this.initializeData();
  }

  private initializeData(): void {
    // Load from localStorage or initialize with mock data
    const savedRooms = this.storageService.getItem<Room[]>('rooms');
    const savedRoomTypes = this.storageService.getItem<RoomType[]>('roomTypes');
    const savedRoomRates = this.storageService.getItem<RoomRate[]>('roomRates');

    if (savedRooms) {
      this.rooms.set(savedRooms);
      this.roomsSubject.next(savedRooms);
    } else {
      this.initializeMockData();
    }

    if (savedRoomTypes) {
      this.roomTypes.set(savedRoomTypes);
      this.roomTypesSubject.next(savedRoomTypes);
    }

    if (savedRoomRates) {
      this.roomRates.set(savedRoomRates);
      this.roomRatesSubject.next(savedRoomRates);
    }
  }

  private initializeMockData(): void {
    const roomTypes: RoomType[] = [
      {
        id: 'rt1',
        name: 'Standard Room',
        description: 'Comfortable room with basic amenities',
        basePrice: 100,
        maxOccupancy: 2,
        amenities: ['WiFi', 'TV', 'Air Conditioning', 'Private Bathroom'],
        size: 25
      },
      {
        id: 'rt2',
        name: 'Deluxe Room',
        description: 'Spacious room with premium amenities',
        basePrice: 150,
        maxOccupancy: 3,
        amenities: ['WiFi', 'TV', 'Air Conditioning', 'Private Bathroom', 'Mini Bar', 'Balcony'],
        size: 35
      },
      {
        id: 'rt3',
        name: 'Suite',
        description: 'Luxury suite with separate living area',
        basePrice: 250,
        maxOccupancy: 4,
        amenities: ['WiFi', 'TV', 'Air Conditioning', 'Private Bathroom', 'Mini Bar', 'Balcony', 'Living Room', 'Kitchenette'],
        size: 60
      }
    ];

    const rooms: Room[] = [];
    let roomNumber = 101;

    // Generate rooms for each floor (1-5)
    for (let floor = 1; floor <= 5; floor++) {
      for (let i = 0; i < 10; i++) {
        const roomType = roomTypes[i % roomTypes.length];
        rooms.push({
          id: `room_${roomNumber}`,
          number: roomNumber.toString(),
          type: roomType,
          floor: floor,
          status: RoomStatus.AVAILABLE,
          amenities: roomType.amenities,
          basePrice: roomType.basePrice,
          maxOccupancy: roomType.maxOccupancy,
          size: roomType.size,
          description: roomType.description,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        roomNumber++;
      }
    }

    this.roomTypes.set(roomTypes);
    this.roomTypesSubject.next(roomTypes);
    this.rooms.set(rooms);
    this.roomsSubject.next(rooms);

    this.storageService.setItem('roomTypes', roomTypes);
    this.storageService.setItem('rooms', rooms);
  }

  getRooms(): Observable<Room[]> {
    return this.rooms$;
  }

  getRoomTypes(): Observable<RoomType[]> {
    return this.roomTypes$;
  }

  getRoomById(id: string): Room | undefined {
    return this.rooms().find(room => room.id === id);
  }

  getRoomsByType(typeId: string): Room[] {
    return this.rooms().filter(room => room.type.id === typeId);
  }

  getRoomsByFloor(floor: number): Room[] {
    return this.rooms().filter(room => room.floor === floor);
  }

  getAvailableRooms(request: AvailabilityRequest): Observable<RoomAvailability[]> {
    return new Observable(observer => {
      setTimeout(() => {
        const availableRooms: RoomAvailability[] = [];
        const { checkIn, checkOut, adults, children, roomTypeId } = request;
        const totalGuests = adults + children;

        const filteredRooms = this.rooms().filter(room => {
          // Filter by room type if specified
          if (roomTypeId && room.type.id !== roomTypeId) {
            return false;
          }

          // Check occupancy
          if (room.maxOccupancy < totalGuests) {
            return false;
          }

          // Check room status
          if (room.status !== RoomStatus.AVAILABLE) {
            return false;
          }

          return true;
        });

        filteredRooms.forEach(room => {
          // Calculate price based on room rates and dates
          const price = this.calculateRoomPrice(room, checkIn, checkOut);
          
          availableRooms.push({
            roomId: room.id,
            roomNumber: room.number,
            roomType: room.type.name,
            available: true,
            price: price,
            checkIn,
            checkOut
          });
        });

        observer.next(availableRooms);
        observer.complete();
      }, 500);
    });
  }

  private calculateRoomPrice(room: Room, checkIn: Date, checkOut: Date): number {
    // Simple price calculation - in production, this would consider:
    // - Seasonal rates
    // - Weekend/holiday pricing
    // - Length of stay discounts
    // - Dynamic pricing based on demand
    
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
    return room.basePrice * nights;
  }

  updateRoomStatus(roomId: string, status: RoomStatus): void {
    const rooms = this.rooms();
    const roomIndex = rooms.findIndex(room => room.id === roomId);
    
    if (roomIndex !== -1) {
      rooms[roomIndex].status = status;
      rooms[roomIndex].updatedAt = new Date();
      
      this.rooms.set([...rooms]);
      this.roomsSubject.next([...rooms]);
      this.storageService.setItem('rooms', rooms);
    }
  }

  createRoom(room: Omit<Room, 'id' | 'createdAt' | 'updatedAt'>): void {
    const newRoom: Room = {
      ...room,
      id: this.storageService.generateId(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const rooms = [...this.rooms(), newRoom];
    this.rooms.set(rooms);
    this.roomsSubject.next(rooms);
    this.storageService.setItem('rooms', rooms);
  }

  updateRoom(roomId: string, updates: Partial<Room>): void {
    const rooms = this.rooms();
    const roomIndex = rooms.findIndex(room => room.id === roomId);
    
    if (roomIndex !== -1) {
      rooms[roomIndex] = {
        ...rooms[roomIndex],
        ...updates,
        updatedAt: new Date()
      };
      
      this.rooms.set([...rooms]);
      this.roomsSubject.next([...rooms]);
      this.storageService.setItem('rooms', rooms);
    }
  }

  deleteRoom(roomId: string): void {
    const rooms = this.rooms().filter(room => room.id !== roomId);
    this.rooms.set(rooms);
    this.roomsSubject.next(rooms);
    this.storageService.setItem('rooms', rooms);
  }
}
