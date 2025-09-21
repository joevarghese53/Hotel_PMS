import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatListModule } from '@angular/material/list';
import { GuestService } from '../../services/guest.service';
import { ReservationService } from '../../services/reservation.service';
import { RoomService } from '../../services/room.service';
import { Guest, LoyaltyTier, GuestHistory, ReservationSummary } from '../../models';

@Component({
  selector: 'app-guests',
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
    MatSnackBarModule,
    MatChipsModule,
    MatListModule
  ],
  templateUrl: './guests.component.html',
  styleUrls: ['./guests.component.scss']
})
export class GuestsComponent implements OnInit {
  public guests = signal<Guest[]>([]);
  public isLoading = signal(false);
  public showForm = signal(false);
  public editing = signal<Guest | null>(null);
  public selected = signal<Guest | null>(null);
  public history = signal<GuestHistory | null>(null);
  public benefits = signal<string[]>([]);

  public LoyaltyTier = LoyaltyTier;
  public form: FormGroup;
  public displayedColumns: string[] = ['name', 'email', 'phone', 'tier', 'spent', 'stays', 'actions'];
  public search = signal('');

  constructor(
    private fb: FormBuilder,
    private guestService: GuestService,
    private reservationService: ReservationService,
    private roomService: RoomService,
    private snackBar: MatSnackBar
  ) {
    this.form = this.createForm();
  }

  ngOnInit(): void {
    this.load();
  }

  private createForm(): FormGroup {
    return this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required],
      address: this.fb.group({
        street: [''],
        city: [''],
        state: [''],
        country: [''],
        postalCode: ['']
      }),
      preferences: this.fb.group({
        roomType: [''],
        floor: [null],
        smoking: [false],
        specialRequests: [''],
        dietaryRestrictions: [[]]
      }),
      loyaltyTier: [LoyaltyTier.BRONZE, Validators.required]
    });
  }

  private load(): void {
    this.isLoading.set(true);
    this.guestService.getGuests().subscribe(gs => this.guests.set(gs));
    this.isLoading.set(false);
  }

  public filteredGuests(): Guest[] {
    const q = this.search().toLowerCase();
    if (!q) return this.guests();
    return this.guests().filter(g =>
      `${g.firstName} ${g.lastName}`.toLowerCase().includes(q) ||
      g.email.toLowerCase().includes(q) ||
      g.phone.includes(this.search())
    );
  }

  public onAdd(): void {
    this.showForm.set(true);
    this.editing.set(null);
    this.form.reset();
    this.form.patchValue({ loyaltyTier: LoyaltyTier.BRONZE });
  }

  public onEdit(guest: Guest): void {
    this.showForm.set(true);
    this.editing.set(guest);
    this.form.patchValue(guest);
  }

  public onCancel(): void {
    this.showForm.set(false);
    this.editing.set(null);
    this.form.reset();
  }

  public onSave(): void {
    if (this.form.invalid) {
      Object.values(this.form.controls).forEach(c => c.markAsTouched());
      this.snackBar.open('Please fix errors in the form', 'Close', { duration: 3000 });
      return;
    }

    const v = this.form.value as any;

    if (!this.editing()) {
      const created = this.guestService.createGuest({
        firstName: v.firstName,
        lastName: v.lastName,
        email: v.email,
        phone: v.phone,
        address: v.address,
        preferences: v.preferences,
        loyaltyTier: v.loyaltyTier
      });
      this.snackBar.open('Guest added', 'Close', { duration: 2500 });
    } else {
      this.guestService.updateGuest(this.editing()!.id, v);
      this.snackBar.open('Guest updated', 'Close', { duration: 2500 });
    }

    this.showForm.set(false);
    this.editing.set(null);
  }

  public onDelete(guest: Guest): void {
    if (confirm(`Delete ${guest.firstName} ${guest.lastName}?`)) {
      this.guestService.deleteGuest(guest.id);
      this.snackBar.open('Guest deleted', 'Close', { duration: 2500 });
    }
  }

  public fullName(g: Guest): string { return `${g.firstName} ${g.lastName}`; }
  public formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  // Details panel
  public onViewDetails(guest: Guest): void {
    this.selected.set(guest);
    try {
      const hist = this.guestService.getGuestHistory(guest.id);
      this.history.set(hist);
      this.benefits.set(this.guestService.getLoyaltyTierBenefits(guest.loyaltyTier));
    } catch (e) {
      this.snackBar.open('Unable to load guest history', 'Close', { duration: 3000 });
    }
  }

  public onCloseDetails(): void {
    this.selected.set(null);
    this.history.set(null);
    this.benefits.set([]);
  }

  public roomLabelFromSummary(s: ReservationSummary): string {
    const res = this.reservationService.getReservationById(s.id);
    if (res) {
      const room = this.roomService.getRoomById(res.roomId);
      if (room) return `${room.number} (${room.type.name})`;
    }
    return s.roomNumber;
  }
}
