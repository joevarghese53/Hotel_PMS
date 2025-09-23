import { Injectable, signal } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { Guest, GuestHistory, ReservationSummary, LoyaltyTier, Address, GuestPreferences } from '../models';
import { StorageService } from './storage.service';
import { ReservationService } from './reservation.service';

@Injectable({
  providedIn: 'root'
})
export class GuestService {
  private guestsSubject = new BehaviorSubject<Guest[]>([]);
  public guests$ = this.guestsSubject.asObservable();

  // Signals for reactive state
  public guests = signal<Guest[]>([]);

  constructor(
    private storageService: StorageService,
    private reservationService: ReservationService
  ) {
    this.initializeData();
  }

  private initializeData(): void {
    const savedGuests = this.storageService.getItem<Guest[]>('guests');
    if (savedGuests) {
      this.guests.set(savedGuests);
      this.guestsSubject.next(savedGuests);
    } else {
      this.initializeMockData();
    }
  }

  private initializeMockData(): void {
    const mockGuests: Guest[] = [
      {
        id: 'guest1',
        firstName: 'John',
        lastName: 'Smith',
        email: 'john.smith@email.com',
        phone: '+1-555-0123',
        dateOfBirth: new Date('1985-03-15'),
        nationality: 'US',
        address: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          country: 'USA',
          postalCode: '10001'
        },
        preferences: {
          roomType: 'Deluxe Room',
          floor: 3,
          smoking: false,
          specialRequests: 'High floor, quiet room',
          dietaryRestrictions: ['Vegetarian']
        },
        loyaltyTier: LoyaltyTier.GOLD,
        totalStays: 12,
        totalSpent: 4500,
        lastVisit: new Date('2024-01-15'),
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2024-01-15')
      },
      {
        id: 'guest2',
        firstName: 'Sarah',
        lastName: 'Johnson',
        email: 'sarah.johnson@email.com',
        phone: '+1-555-0456',
        dateOfBirth: new Date('1990-07-22'),
        nationality: 'CA',
        address: {
          street: '456 Oak Ave',
          city: 'Toronto',
          state: 'ON',
          country: 'Canada',
          postalCode: 'M5V 3A8'
        },
        preferences: {
          roomType: 'Standard Room',
          floor: 2,
          smoking: false,
          specialRequests: 'Near elevator',
          dietaryRestrictions: []
        },
        loyaltyTier: LoyaltyTier.SILVER,
        totalStays: 5,
        totalSpent: 1200,
        lastVisit: new Date('2024-02-10'),
        createdAt: new Date('2023-06-01'),
        updatedAt: new Date('2024-02-10')
      }
    ];

    this.guests.set(mockGuests);
    this.guestsSubject.next(mockGuests);
    this.storageService.setItem('guests', mockGuests);
  }

  getGuests(): Observable<Guest[]> {
    return this.guests$;
  }

  getGuestById(id: string): Guest | undefined {
    return this.guests().find(guest => guest.id === id);
  }

  searchGuests(query: string): Guest[] {
    const lowerQuery = query.toLowerCase();
    return this.guests().filter(guest => 
      guest.firstName.toLowerCase().includes(lowerQuery) ||
      guest.lastName.toLowerCase().includes(lowerQuery) ||
      guest.email.toLowerCase().includes(lowerQuery) ||
      guest.phone.includes(query)
    );
  }

  createGuest(guestData: Omit<Guest, 'id' | 'totalStays' | 'totalSpent' | 'lastVisit' | 'createdAt' | 'updatedAt'>): Guest {
    const newGuest: Guest = {
      ...guestData,
      id: this.storageService.generateId(),
      totalStays: 0,
      totalSpent: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const guests = [...this.guests(), newGuest];
    this.guests.set(guests);
    this.guestsSubject.next(guests);
    this.storageService.setItem('guests', guests);

    return newGuest;
  }

  updateGuest(guestId: string, updates: Partial<Guest>): void {
    const guests = this.guests();
    const guestIndex = guests.findIndex(guest => guest.id === guestId);
    
    if (guestIndex !== -1) {
      guests[guestIndex] = {
        ...guests[guestIndex],
        ...updates,
        updatedAt: new Date()
      };
      
      this.guests.set([...guests]);
      this.guestsSubject.next([...guests]);
      this.storageService.setItem('guests', guests);
    }
  }

  deleteGuest(guestId: string): void {
    const guests = this.guests().filter(guest => guest.id !== guestId);
    this.guests.set(guests);
    this.guestsSubject.next(guests);
    this.storageService.setItem('guests', guests);
  }

  getGuestHistory(guestId: string): GuestHistory {
    const guest = this.getGuestById(guestId);
    if (!guest) {
      throw new Error('Guest not found');
    }

    const reservations = this.reservationService.getReservationsByGuest(guestId);
    const reservationSummaries: ReservationSummary[] = reservations.map(reservation => ({
      id: reservation.id,
      guestName: `${guest.firstName} ${guest.lastName}`,
      roomNumber: 'Room Number', // Would be fetched from room service
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
      status: reservation.status,
      totalAmount: reservation.totalAmount,
      confirmationNumber: reservation.confirmationNumber
    }));

    const totalNights = reservations.reduce((total, reservation) => {
      const checkIn = new Date(reservation.checkIn);
      const checkOut = new Date(reservation.checkOut);
      const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      return total + nights;
    }, 0);

    const totalSpent = reservations.reduce((total, reservation) => total + reservation.totalAmount, 0);
    const averageRating = 4.5; // Would be calculated from actual ratings

    const lastVisit = reservations.length > 0 
      ? new Date(Math.max(...reservations.map(r => new Date(r.checkOut).getTime())))
      : undefined;

    return {
      guestId,
      reservations: reservationSummaries,
      totalStays: reservations.length,
      totalNights,
      totalSpent,
      averageRating,
      lastVisit: lastVisit || new Date()
    };
  }

  // updateLoyaltyTier(guestId: string): void {
  //   const guest = this.getGuestById(guestId);
  //   if (!guest) return;

  //   let newTier: LoyaltyTier = LoyaltyTier.BRONZE;

  //   if (guest.totalSpent >= 10000) {
  //     newTier = LoyaltyTier.PLATINUM;
  //   } else if (guest.totalSpent >= 5000) {
  //     newTier = LoyaltyTier.GOLD;
  //   } else if (guest.totalSpent >= 2000) {
  //     newTier = LoyaltyTier.SILVER;
  //   }

  //   if (newTier !== guest.loyaltyTier) {
  //     this.updateGuest(guestId, { loyaltyTier: newTier });
  //   }
  // }

  getLoyaltyTierBenefits(tier: LoyaltyTier): string[] {
    const benefits: Record<LoyaltyTier, string[]> = {
      [LoyaltyTier.BRONZE]: [
        'Welcome amenities',
        'Late checkout until 1 PM'
      ],
      [LoyaltyTier.SILVER]: [
        'Welcome amenities',
        'Late checkout until 2 PM',
        'Room upgrade (subject to availability)',
        'Complimentary WiFi'
      ],
      [LoyaltyTier.GOLD]: [
        'Welcome amenities',
        'Late checkout until 3 PM',
        'Room upgrade (subject to availability)',
        'Complimentary WiFi',
        'Priority check-in',
        'Complimentary breakfast'
      ],
      [LoyaltyTier.PLATINUM]: [
        'Welcome amenities',
        'Late checkout until 4 PM',
        'Room upgrade (subject to availability)',
        'Complimentary WiFi',
        'Priority check-in',
        'Complimentary breakfast',
        'Executive lounge access',
        'Personal concierge service'
      ]
    };

    return benefits[tier];
  }

  // getGuestStatistics(): { totalGuests: number; newGuests: number; returningGuests: number; averageSpent: number } {
  //   const guests = this.guests();
  //   const totalGuests = guests.length;
  //   const newGuests = guests.filter(guest => {
  //     const createdDate = new Date(guest.createdAt);
  //     const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  //     return createdDate >= thirtyDaysAgo;
  //   }).length;
  //   const returningGuests = guests.filter(guest => guest.totalStays > 1).length;
  //   const averageSpent = totalGuests > 0 
  //     ? guests.reduce((sum, guest) => sum + guest.totalSpent, 0) / totalGuests 
  //     : 0;

  //   return {
  //     totalGuests,
  //     newGuests,
  //     returningGuests,
  //     averageSpent
  //   };
  // }
}
