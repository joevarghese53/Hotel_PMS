import { Injectable, signal } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { 
  Reservation, 
  ReservationRequest, 
  ReservationStatus, 
  ReservationSummary,
  AvailabilityRequest,
  RoomAvailability 
} from '../models';
import { RoomStatus } from '../models';
import { StorageService } from './storage.service';
import { RoomService } from './room.service';
// (duplicate import removed)

@Injectable({
  providedIn: 'root'
})
export class ReservationService {
  private reservationsSubject = new BehaviorSubject<Reservation[]>([]);
  public reservations$ = this.reservationsSubject.asObservable();

  // Signals for reactive state
  public reservations = signal<Reservation[]>([]);

  constructor(
    private storageService: StorageService,
    private roomService: RoomService
  ) {
    this.initializeData();
  }

  private initializeData(): void {
    const savedReservations = this.storageService.getItem<Reservation[]>('reservations');
    if (savedReservations) {
      this.reservations.set(savedReservations);
      this.reservationsSubject.next(savedReservations);
    } else {
      this.reservations.set([]);
      this.reservationsSubject.next([]);
    }
  }

  getReservations(): Observable<Reservation[]> {
    return this.reservations$;
  }

  getReservationById(id: string): Reservation | undefined {
    return this.reservations().find(reservation => reservation.id === id);
  }

  getReservationsByGuest(guestId: string): Reservation[] {
    return this.reservations().filter(reservation => reservation.guestId === guestId);
  }

  getReservationsByRoom(roomId: string): Reservation[] {
    return this.reservations().filter(reservation => reservation.roomId === roomId);
  }

  getReservationsByDateRange(startDate: Date, endDate: Date): Reservation[] {
    return this.reservations().filter(reservation => {
      const checkIn = new Date(reservation.checkIn);
      const checkOut = new Date(reservation.checkOut);
      
      return (checkIn >= startDate && checkIn <= endDate) ||
             (checkOut >= startDate && checkOut <= endDate) ||
             (checkIn <= startDate && checkOut >= endDate);
    });
  }

  getUpcomingCheckIns(days: number = 7): Observable<Reservation[]> {
    return new Observable(observer => {
      const today = new Date();
      const futureDate = new Date(today.getTime() + (days * 24 * 60 * 60 * 1000));
      
      const upcomingCheckIns = this.reservations().filter(reservation => {
        const checkIn = new Date(reservation.checkIn);
        return checkIn >= today && 
               checkIn <= futureDate && 
               (reservation.status === ReservationStatus.CONFIRMED || 
                reservation.status === ReservationStatus.PENDING);
      });
      
      observer.next(upcomingCheckIns);
      observer.complete();
    });
  }

  getUpcomingCheckOuts(days: number = 7): Observable<Reservation[]> {
    return new Observable(observer => {
      const today = new Date();
      const futureDate = new Date(today.getTime() + (days * 24 * 60 * 60 * 1000));
      
      const upcomingCheckOuts = this.reservations().filter(reservation => {
        const checkOut = new Date(reservation.checkOut);
        return checkOut >= today && 
               checkOut <= futureDate && 
               reservation.status === ReservationStatus.CHECKED_IN;
      });
      
      observer.next(upcomingCheckOuts);
      observer.complete();
    });
  }

  checkAvailability(request: AvailabilityRequest): Observable<RoomAvailability[]> {
    return this.roomService.getAvailableRooms(request);
  }

  createReservation(request: ReservationRequest): Observable<Reservation> {
    return new Observable(observer => {
      // Check for double booking
      this.checkDoubleBooking(request).then(isDoubleBooked => {
        if (isDoubleBooked) {
          observer.error(new Error('Room is not available for the selected dates'));
          return;
        }

        // Find available room
        this.roomService.getAvailableRooms({
          checkIn: request.checkIn,
          checkOut: request.checkOut,
          adults: request.adults,
          children: request.children,
          roomTypeId: request.roomTypeId
        }).subscribe(availableRooms => {
          if (availableRooms.length === 0) {
            observer.error(new Error('No rooms available for the selected dates'));
            return;
          }

          // Create reservation
          const room = this.roomService.getRoomById(availableRooms[0].roomId);
          if (!room) {
            observer.error(new Error('Room not found'));
            return;
          }

          const totalAmount = availableRooms[0].price;
          const confirmationNumber = this.storageService.generateConfirmationNumber();

          const reservation: Reservation = {
            id: this.storageService.generateId(),
            guestId: request.guestId,
            roomId: room.id,
            checkIn: request.checkIn,
            checkOut: request.checkOut,
            adults: request.adults,
            children: request.children,
            status: ReservationStatus.CONFIRMED,
            totalAmount: totalAmount,
            paidAmount: 0,
            balance: totalAmount,
            specialRequests: request.specialRequests,
            source: request.source,
            confirmationNumber: confirmationNumber,
            createdAt: new Date(),
            updatedAt: new Date()
          };

          // Save reservation
          const reservations = [...this.reservations(), reservation];
          this.reservations.set(reservations);
          this.reservationsSubject.next(reservations);
          this.storageService.setItem('reservations', reservations);

          // Update room status
          this.roomService.updateRoomStatus(room.id, RoomStatus.OCCUPIED);
          this.roomService.updateRoomStatus(room.id, RoomStatus.OCCUPIED);

          observer.next(reservation);
          observer.complete();
        });
      });
    });
  }

  /**
   * Update an existing reservation. If date/occupancy/roomType changed, re-check availability
   * and reassign a room and total price accordingly.
   */
  updateReservation(
    reservationId: string,
    updates: Partial<Pick<Reservation, 'checkIn' | 'checkOut' | 'adults' | 'children' | 'specialRequests' | 'source' | 'guestId'>> & { roomTypeId?: string }
  ): Observable<Reservation> {
    return new Observable(observer => {
      const current = this.getReservationById(reservationId);
      if (!current) {
        observer.error(new Error('Reservation not found'));
        return;
      }

      const nextCheckIn = updates.checkIn ?? current.checkIn;
      const nextCheckOut = updates.checkOut ?? current.checkOut;
      const nextAdults = updates.adults ?? current.adults;
      const nextChildren = updates.children ?? current.children;

      const currentRoom = this.roomService.getRoomById(current.roomId);
      const roomTypeId = updates.roomTypeId ?? currentRoom?.type.id;

      if (!roomTypeId) {
        observer.error(new Error('Room type could not be determined'));
        return;
      }

      // If core booking parameters changed, re-evaluate availability and pricing
      const requiresReassignment = (
        updates.checkIn || updates.checkOut || updates.adults !== undefined || updates.children !== undefined || updates.roomTypeId !== undefined
      );

      const finalizeUpdate = (roomId: string, price: number) => {
        const reservations = this.reservations();
        const idx = reservations.findIndex(r => r.id === reservationId);
        if (idx === -1) {
          observer.error(new Error('Reservation not found'));
          return;
        }

        const updated: Reservation = {
          ...reservations[idx],
          guestId: updates.guestId ?? reservations[idx].guestId,
          roomId,
          checkIn: nextCheckIn,
          checkOut: nextCheckOut,
          adults: nextAdults,
          children: nextChildren,
          specialRequests: updates.specialRequests ?? reservations[idx].specialRequests,
          source: updates.source ?? reservations[idx].source,
          totalAmount: price,
          balance: price - reservations[idx].paidAmount,
          updatedAt: new Date()
        };

        reservations[idx] = updated;
        this.reservations.set([...reservations]);
        this.reservationsSubject.next([...reservations]);
        this.storageService.setItem('reservations', reservations);
        observer.next(updated);
        observer.complete();
      };

      if (!requiresReassignment) {
        // Simple metadata update
        finalizeUpdate(current.roomId, current.totalAmount);
        return;
      }

  // Re-check availability and price
      this.roomService.getAvailableRooms({
        checkIn: nextCheckIn,
        checkOut: nextCheckOut,
        adults: nextAdults,
        children: nextChildren,
        roomTypeId
      } as AvailabilityRequest).subscribe(availableRooms => {
        // If the current room still satisfies availability, keep it
        const stillAvailable = availableRooms.find(a => a.roomId === current.roomId);
        if (stillAvailable) {
          finalizeUpdate(current.roomId, stillAvailable.price);
          return;
        }

        if (availableRooms.length === 0) {
          observer.error(new Error('No rooms available for the selected updates'));
          return;
        }

        const chosen = availableRooms[0];
        finalizeUpdate(chosen.roomId, chosen.price);
      });
    });
  }

  /**
   * Permanently remove a reservation. If applicable, mark the room available.
   */
  deleteReservation(reservationId: string): void {
    const reservations = this.reservations();
    const toDelete = reservations.find(r => r.id === reservationId);
    const remaining = reservations.filter(r => r.id !== reservationId);
    this.reservations.set(remaining);
    this.reservationsSubject.next(remaining);
    this.storageService.setItem('reservations', remaining);

    if (toDelete) {
      // Best-effort: free the room
      this.roomService.updateRoomStatus(toDelete.roomId, RoomStatus.AVAILABLE);
    }
  }

  private async checkDoubleBooking(request: ReservationRequest): Promise<boolean> {
    const existingReservations = this.reservations().filter(reservation => {
      const checkIn = new Date(reservation.checkIn);
      const checkOut = new Date(reservation.checkOut);
      const requestCheckIn = new Date(request.checkIn);
      const requestCheckOut = new Date(request.checkOut);

      // Check if dates overlap
      return (requestCheckIn < checkOut && requestCheckOut > checkIn) &&
             (reservation.status === ReservationStatus.CONFIRMED ||
              reservation.status === ReservationStatus.CHECKED_IN);
    });

    // If we have room type filter, check if any existing reservation uses that room type
    if (request.roomTypeId) {
      const roomsWithType = this.roomService.getRoomsByType(request.roomTypeId);
      const roomIds = roomsWithType.map(room => room.id);
      
      return existingReservations.some(reservation => 
        roomIds.includes(reservation.roomId)
      );
    }

    return existingReservations.length > 0;
  }

  updateReservationStatus(reservationId: string, status: ReservationStatus): void {
    const reservations = this.reservations();
    const reservationIndex = reservations.findIndex(reservation => reservation.id === reservationId);
    
    if (reservationIndex !== -1) {
      const reservation = reservations[reservationIndex];
      reservations[reservationIndex] = {
        ...reservation,
        status,
        updatedAt: new Date()
      };

      // Update room status based on reservation status
      if (status === ReservationStatus.CHECKED_IN) {
        this.roomService.updateRoomStatus(reservation.roomId, RoomStatus.OCCUPIED);
      } else if (status === ReservationStatus.CHECKED_OUT) {
        this.roomService.updateRoomStatus(reservation.roomId, RoomStatus.CLEANING);
      }

      this.reservations.set([...reservations]);
      this.reservationsSubject.next([...reservations]);
      this.storageService.setItem('reservations', reservations);
    }
  }

  cancelReservation(reservationId: string, reason?: string): void {
    const reservations = this.reservations();
    const reservationIndex = reservations.findIndex(reservation => reservation.id === reservationId);
    
    if (reservationIndex !== -1) {
      const reservation = reservations[reservationIndex];
      reservations[reservationIndex] = {
        ...reservation,
        status: ReservationStatus.CANCELLED,
        cancelledAt: new Date(),
        cancellationReason: reason,
        updatedAt: new Date()
      };

    // Update room status to available
    this.roomService.updateRoomStatus(reservation.roomId, RoomStatus.AVAILABLE);

      this.reservations.set([...reservations]);
      this.reservationsSubject.next([...reservations]);
      this.storageService.setItem('reservations', reservations);
    }
  }

  getReservationSummary(reservationId: string): ReservationSummary | undefined {
    const reservation = this.getReservationById(reservationId);
    if (!reservation) return undefined;

    // In a real app, you'd fetch guest and room details from their respective services
    return {
      id: reservation.id,
      guestName: 'Guest Name', // Would be fetched from guest service
      roomNumber: 'Room Number', // Would be fetched from room service
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
      status: reservation.status,
      totalAmount: reservation.totalAmount,
      confirmationNumber: reservation.confirmationNumber
    };
  }
}
