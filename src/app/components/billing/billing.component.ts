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
import { MatListModule } from '@angular/material/list';
import { MatChipsModule } from '@angular/material/chips';
import { BillingService } from '../../services/billing.service';
import { ReservationService } from '../../services/reservation.service';
import { GuestService } from '../../services/guest.service';
import { Invoice, Payment, PaymentMethod, InvoiceStatus, LineItemCategory, Guest, Reservation } from '../../models';

@Component({
  selector: 'app-billing',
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
    MatSnackBarModule,
    MatMenuModule,
    MatTooltipModule,
    MatListModule,
    MatChipsModule
  ],
  templateUrl: './billing.component.html',
  styleUrls: ['./billing.component.scss']
})
export class BillingComponent implements OnInit {
  public invoices = signal<Invoice[]>([]);
  public selected = signal<Invoice | null>(null);
  public guests = signal<Guest[]>([]);
  public reservations = signal<Reservation[]>([]);
  public showCreate = signal(false);
  public paymentForm: FormGroup;
  public createForm: FormGroup;

  public displayedColumns = ['number', 'guest', 'dates', 'total', 'status', 'actions'];

  constructor(
    private fb: FormBuilder,
    private billingService: BillingService,
    private reservationService: ReservationService,
    private guestService: GuestService,
    private snackBar: MatSnackBar
  ) {
    this.paymentForm = this.fb.group({
      amount: [0, [Validators.required, Validators.min(0.01)]],
      method: [PaymentMethod.CREDIT_CARD, Validators.required],
      notes: ['']
    });
    this.createForm = this.fb.group({
      reservationId: ['', Validators.required],
      guestId: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.billingService.getInvoices().subscribe(inv => this.invoices.set(inv));
    this.guestService.getGuests().subscribe(gs => this.guests.set(gs));
    this.reservationService.getReservations().subscribe(rs => this.reservations.set(rs));
  }

  public formatCurrency(v: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
  }

  public guestName(id: string): string {
    const g = this.guests().find(x => x.id === id); return g ? `${g.firstName} ${g.lastName}` : '—';
  }

  public reservationDates(id: string): string {
    const r = this.reservations().find(x => x.id === id); return r ? `${new Date(r.checkIn).toLocaleDateString()} → ${new Date(r.checkOut).toLocaleDateString()}` : '—';
  }

  public onSelect(inv: Invoice): void { this.selected.set(inv); }
  public onCloseDetails(): void { this.selected.set(null); }

  public onCreate(): void { this.showCreate.set(true); this.createForm.reset(); }
  public onCancelCreate(): void { this.showCreate.set(false); }
  public onSubmitCreate(): void {
    if (this.createForm.invalid) { this.snackBar.open('Select reservation and guest', 'Close', { duration: 2500 }); return; }
    const { reservationId, guestId } = this.createForm.value as any;
    const items = [ this.billingService.createLineItem('Room charges', 1, 100, LineItemCategory.ROOM_RATE, true) ];
    const inv = this.billingService.createInvoice(reservationId, guestId, items);
    this.snackBar.open(`Invoice ${inv.invoiceNumber} created`, 'Close', { duration: 2500 });
    this.showCreate.set(false);
  }

  public onAddLine(desc: string, qty: number, price: number, category: string | LineItemCategory): void {
    if (!this.selected()) return; 
    const cat = (category as LineItemCategory) ?? LineItemCategory.SERVICE;
    this.billingService.addLineItemToInvoice(this.selected()!.id, { description: desc, quantity: qty, unitPrice: price, category: cat });
    this.refreshSelected();
  }

  public onRemoveLine(lineId: string): void {
    if (!this.selected()) return; 
    this.billingService.removeLineItemFromInvoice(this.selected()!.id, lineId);
    this.refreshSelected();
  }

  public onPay(): void {
    if (!this.selected()) return; 
    if (this.paymentForm.invalid) { this.snackBar.open('Enter a valid amount', 'Close', { duration: 2500 }); return; }
    const { amount, method, notes } = this.paymentForm.value as any;
    this.billingService.processPayment({ invoiceId: this.selected()!.id, amount, method: method as PaymentMethod, notes }).subscribe({
      next: () => { this.snackBar.open('Payment processed', 'Close', { duration: 2500 }); this.refreshSelected(); },
      error: (err) => this.snackBar.open(err.message || 'Payment failed', 'Close', { duration: 3000 })
    });
  }

  private refreshSelected(): void {
    if (!this.selected()) return;
    const latest = this.billingService.getInvoiceById(this.selected()!.id);
    if (latest) this.selected.set(latest);
  }
}
