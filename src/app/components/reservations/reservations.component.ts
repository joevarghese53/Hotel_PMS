import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ReservationService } from '../../services/reservation.service';
import { GuestService } from '../../services/guest.service';
import { RoomService } from '../../services/room.service';
import { Guest, Reservation, ReservationRequest, ReservationSource, ReservationStatus, Room, RoomType } from '../../models';

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatSnackBarModule
  ],
  templateUrl: './reservations.component.html',
  styleUrl: './reservations.component.scss'
})
export class ReservationsComponent implements OnInit {
  public ReservationStatus = ReservationStatus;
  public reservations = signal<Reservation[]>([]);
  public guests = signal<Guest[]>([]);
  public roomTypes = signal<RoomType[]>([]);
  public rooms = signal<Room[]>([]);
  public isLoading = signal(false);
  public showForm = signal(false);
  public editing = signal<Reservation | null>(null);

  public form: FormGroup;
  public displayedColumns: string[] = ['confirmation', 'guest', 'room', 'dates', 'status', 'total', 'actions'];

  constructor(
    private fb: FormBuilder,
    private reservationService: ReservationService,
    private guestService: GuestService,
    private roomService: RoomService,
    private snackBar: MatSnackBar
  ) {
    this.form = this.createForm();
  }

  ngOnInit(): void {
    this.loadData();
  }

  private createForm(): FormGroup {
    const start = new Date();
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return this.fb.group({
      guestId: ['', Validators.required],
      roomTypeId: ['', Validators.required],
      checkIn: [this.formatDateForInput(start), Validators.required],
      checkOut: [this.formatDateForInput(end), Validators.required],
      adults: [1, [Validators.required, Validators.min(1)]],
      children: [0, [Validators.required, Validators.min(0)]],
      source: [ReservationSource.DIRECT, Validators.required],
      specialRequests: ['']
    });
  }

  private loadData(): void {
    this.isLoading.set(true);
    this.reservationService.getReservations().subscribe(list => this.reservations.set(list));
    this.guestService.getGuests().subscribe(g => this.guests.set(g));
    this.roomService.getRoomTypes().subscribe(rt => this.roomTypes.set(rt));
    this.roomService.getRooms().subscribe(r => this.rooms.set(r));
    this.isLoading.set(false);
  }

  public onAdd(): void {
    this.showForm.set(true);
    this.editing.set(null);
    this.form.reset();
    const start = new Date();
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    this.form.patchValue({
      checkIn: this.formatDateForInput(start),
      checkOut: this.formatDateForInput(end),
      adults: 1,
      children: 0,
      source: ReservationSource.DIRECT
    });
  }

  public onEdit(reservation: Reservation): void {
    this.editing.set(reservation);
    this.showForm.set(true);
    const room = this.rooms().find(r => r.id === reservation.roomId);
    this.form.patchValue({
      guestId: reservation.guestId,
      roomTypeId: room?.type.id ?? '',
      checkIn: this.formatDateForInput(reservation.checkIn),
      checkOut: this.formatDateForInput(reservation.checkOut),
      adults: reservation.adults,
      children: reservation.children,
      source: reservation.source,
      specialRequests: reservation.specialRequests ?? ''
    });
  }

  public onCancelForm(): void {
    this.showForm.set(false);
    this.editing.set(null);
    this.form.reset();
  }

  public onSave(): void {
    if (this.form.invalid) {
      this.markTouched();
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    const v = this.form.value;
    if (!this.editing()) {
      const req: ReservationRequest = {
        guestId: v.guestId,
        roomTypeId: v.roomTypeId,
        checkIn: new Date(v.checkIn),
        checkOut: new Date(v.checkOut),
        adults: v.adults,
        children: v.children,
        specialRequests: v.specialRequests,
        source: v.source
      };
      this.reservationService.createReservation(req).subscribe({
        next: () => {
          this.snackBar.open('Reservation created', 'Close', { duration: 2500 });
          this.showForm.set(false);
        },
        error: (err) => this.snackBar.open(err.message || 'Failed to create reservation', 'Close', { duration: 3000 })
      });
    } else {
      this.reservationService.updateReservation(this.editing()!.id, {
        guestId: v.guestId,
        roomTypeId: v.roomTypeId,
        checkIn: new Date(v.checkIn),
        checkOut: new Date(v.checkOut),
        adults: v.adults,
        children: v.children,
        specialRequests: v.specialRequests,
        source: v.source
      }).subscribe({
        next: () => {
          this.snackBar.open('Reservation updated', 'Close', { duration: 2500 });
          this.showForm.set(false);
          this.editing.set(null);
        },
        error: (err) => this.snackBar.open(err.message || 'Failed to update reservation', 'Close', { duration: 3000 })
      });
    }
  }

  public onDelete(reservation: Reservation): void {
    if (confirm(`Delete reservation ${reservation.confirmationNumber}?`)) {
      this.reservationService.deleteReservation(reservation.id);
      this.snackBar.open('Reservation deleted', 'Close', { duration: 2500 });
    }
  }

  public onStatus(reservation: Reservation, status: ReservationStatus): void {
    this.reservationService.updateReservationStatus(reservation.id, status);
    this.snackBar.open(`Status updated to ${status}`, 'Close', { duration: 2500 });
  }

  public onCancelReservation(reservation: Reservation): void {
    if (confirm('Cancel this reservation?')) {
      this.reservationService.cancelReservation(reservation.id);
      this.snackBar.open('Reservation cancelled', 'Close', { duration: 2500 });
    }
  }

  public guestName(guestId: string): string {
    const g = this.guests().find(x => x.id === guestId);
    return g ? `${g.firstName} ${g.lastName}` : 'Unknown Guest';
  }

  public roomLabel(roomId: string): string {
    const r = this.rooms().find(x => x.id === roomId);
    return r ? `${r.number} (${r.type.name})` : '—';
  }

  public formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  private formatDateForInput(date: Date | string): string {
    const d = new Date(date);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private markTouched(): void {
    Object.values(this.form.controls).forEach(c => c.markAsTouched());
  }
}
