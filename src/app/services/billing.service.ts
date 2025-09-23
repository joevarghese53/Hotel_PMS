import { Injectable, signal } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { 
  Invoice, 
  InvoiceStatus, 
  Payment, 
  PaymentMethod, 
  PaymentStatus, 
  PaymentRequest,
  LineItemCategory 
} from '../models';
import { StorageService } from './storage.service';

@Injectable({
  providedIn: 'root'
})
export class BillingService {
  private invoicesSubject = new BehaviorSubject<Invoice[]>([]);
  private paymentsSubject = new BehaviorSubject<Payment[]>([]);

  public invoices$ = this.invoicesSubject.asObservable();
  public payments$ = this.paymentsSubject.asObservable();

  // Signals for reactive state
  public invoices = signal<Invoice[]>([]);
  public payments = signal<Payment[]>([]);

  constructor(private storageService: StorageService) {
    this.initializeData();
  }

  private initializeData(): void {
    const savedInvoices = this.storageService.getItem<Invoice[]>('invoices');
    const savedPayments = this.storageService.getItem<Payment[]>('payments');

    if (savedInvoices) {
      this.invoices.set(savedInvoices);
      this.invoicesSubject.next(savedInvoices);
    } else {
      this.invoices.set([]);
      this.invoicesSubject.next([]);
    }

    if (savedPayments) {
      this.payments.set(savedPayments);
      this.paymentsSubject.next(savedPayments);
    } else {
      this.payments.set([]);
      this.paymentsSubject.next([]);
    }
  }

  getInvoices(): Observable<Invoice[]> {
    return this.invoices$;
  }

  // getPayments(): Observable<Payment[]> {
  //   return this.payments$;
  // }

  getInvoiceById(id: string): Invoice | undefined {
    return this.invoices().find(invoice => invoice.id === id);
  }

  // getInvoicesByReservation(reservationId: string): Invoice[] {
  //   return this.invoices().filter(invoice => invoice.reservationId === reservationId);
  // }

  // getInvoicesByGuest(guestId: string): Invoice[] {
  //   return this.invoices().filter(invoice => invoice.guestId === guestId);
  // }

  // getPaymentsByInvoice(invoiceId: string): Payment[] {
  //   return this.payments().filter(payment => payment.invoiceId === invoiceId);
  // }

  createInvoice(reservationId: string, guestId: string, lineItems: any[]): Invoice {
    const invoiceNumber = this.generateInvoiceNumber();
    const subtotal = lineItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const taxRate = 0.1; // 10% tax rate
    const taxAmount = subtotal * taxRate;
    const totalAmount = subtotal + taxAmount;

    const invoice: Invoice = {
      id: this.storageService.generateId(),
      reservationId,
      guestId,
      invoiceNumber,
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      subtotal,
      taxAmount,
      totalAmount,
      paidAmount: 0,
      balance: totalAmount,
      status: InvoiceStatus.DRAFT,
      lineItems,
      payments: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const invoices = [...this.invoices(), invoice];
    this.invoices.set(invoices);
    this.invoicesSubject.next(invoices);
    this.storageService.setItem('invoices', invoices);

    return invoice;
  }

  /** Recalculate invoice monetary fields based on its line items and payments */
  private recalcInvoice(invoice: Invoice): Invoice {
    const taxRate = 0.1;
    const subtotal = invoice.lineItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const taxAmount = subtotal * taxRate;
    const totalAmount = subtotal + taxAmount;
    const balance = totalAmount - invoice.paidAmount;
    // preserve status if paid; otherwise keep or set overdue
    let status = invoice.status;
    if (balance <= 0) {
      status = InvoiceStatus.PAID;
    } else if (invoice.dueDate < new Date() && status !== InvoiceStatus.CANCELLED) {
      status = InvoiceStatus.OVERDUE;
    }
    return {
      ...invoice,
      subtotal,
      taxAmount,
      totalAmount,
      balance,
      status,
      updatedAt: new Date()
    };
  }

  addLineItemToInvoice(invoiceId: string, item: { description: string; quantity: number; unitPrice: number; category: LineItemCategory; taxable?: boolean }): void {
    const invoices = this.invoices();
    const idx = invoices.findIndex(i => i.id === invoiceId);
    if (idx === -1) return;
    const newItem = this.createLineItem(item.description, item.quantity, item.unitPrice, item.category, item.taxable ?? true);
    const inv = { ...invoices[idx], lineItems: [...invoices[idx].lineItems, newItem] } as Invoice;
    const updated = this.recalcInvoice(inv);
    const newInvoices = [...invoices];
    newInvoices[idx] = updated;
    this.invoices.set(newInvoices);
    this.invoicesSubject.next(newInvoices);
    this.storageService.setItem('invoices', newInvoices);
  }

  removeLineItemFromInvoice(invoiceId: string, lineItemId: string): void {
    const invoices = this.invoices();
    const idx = invoices.findIndex(i => i.id === invoiceId);
    if (idx === -1) return;
    const inv = { ...invoices[idx], lineItems: invoices[idx].lineItems.filter(li => li.id !== lineItemId) } as Invoice;
    const updated = this.recalcInvoice(inv);
    const newInvoices = [...invoices];
    newInvoices[idx] = updated;
    this.invoices.set(newInvoices);
    this.invoicesSubject.next(newInvoices);
    this.storageService.setItem('invoices', newInvoices);
  }

  private generateInvoiceNumber(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    
    return `INV-${year}${month}${day}-${random}`;
  }

  // updateInvoiceStatus(invoiceId: string, status: InvoiceStatus): void {
  //   const invoices = this.invoices();
  //   const invoiceIndex = invoices.findIndex(invoice => invoice.id === invoiceId);
    
  //   if (invoiceIndex !== -1) {
  //     invoices[invoiceIndex].status = status;
  //     invoices[invoiceIndex].updatedAt = new Date();
      
  //     this.invoices.set([...invoices]);
  //     this.invoicesSubject.next([...invoices]);
  //     this.storageService.setItem('invoices', invoices);
  //   }
  // }

  processPayment(paymentRequest: PaymentRequest): Observable<Payment> {
    return new Observable(observer => {
      setTimeout(() => {
        const invoice = this.getInvoiceById(paymentRequest.invoiceId);
        if (!invoice) {
          observer.error(new Error('Invoice not found'));
          return;
        }

        if (paymentRequest.amount > invoice.balance) {
          observer.error(new Error('Payment amount exceeds invoice balance'));
          return;
        }

        const payment: Payment = {
          id: this.storageService.generateId(),
          invoiceId: paymentRequest.invoiceId,
          amount: paymentRequest.amount,
          method: paymentRequest.method,
          status: PaymentStatus.COMPLETED,
          transactionId: paymentRequest.transactionId || this.generateTransactionId(),
          processedAt: new Date(),
          notes: paymentRequest.notes,
          createdAt: new Date()
        };

        // Add payment to invoice
        const updatedInvoice = {
          ...invoice,
          paidAmount: invoice.paidAmount + payment.amount,
          balance: invoice.balance - payment.amount,
          status: invoice.balance - payment.amount <= 0 ? InvoiceStatus.PAID : invoice.status,
          payments: [...invoice.payments, payment],
          updatedAt: new Date()
        };

        // Update invoices
        const invoices = this.invoices().map(inv => 
          inv.id === invoice.id ? updatedInvoice : inv
        );
        this.invoices.set(invoices);
        this.invoicesSubject.next(invoices);
        this.storageService.setItem('invoices', invoices);

        // Add payment to payments list
        const payments = [...this.payments(), payment];
        this.payments.set(payments);
        this.paymentsSubject.next(payments);
        this.storageService.setItem('payments', payments);

        observer.next(payment);
        observer.complete();
      }, 1000);
    });
  }

  private generateTransactionId(): string {
    return 'TXN_' + Math.random().toString(36).substr(2, 9).toUpperCase() + '_' + Date.now();
  }

  // refundPayment(paymentId: string, amount: number, reason?: string): Observable<Payment> {
  //   return new Observable(observer => {
  //     setTimeout(() => {
  //       const payment = this.payments().find(p => p.id === paymentId);
  //       if (!payment) {
  //         observer.error(new Error('Payment not found'));
  //         return;
  //       }

  //       if (amount > payment.amount) {
  //         observer.error(new Error('Refund amount cannot exceed original payment amount'));
  //         return;
  //       }

  //       const refund: Payment = {
  //         id: this.storageService.generateId(),
  //         invoiceId: payment.invoiceId,
  //         amount: -amount, // Negative amount for refund
  //         method: payment.method,
  //         status: PaymentStatus.REFUNDED,
  //         transactionId: this.generateTransactionId(),
  //         processedAt: new Date(),
  //         notes: `Refund for payment ${payment.id}. Reason: ${reason || 'No reason provided'}`,
  //         createdAt: new Date()
  //       };

  //       // Update invoice balance
  //       const invoice = this.getInvoiceById(payment.invoiceId);
  //       if (invoice) {
  //         const updatedInvoice = {
  //           ...invoice,
  //           paidAmount: invoice.paidAmount - amount,
  //           balance: invoice.balance + amount,
  //           status: InvoiceStatus.OVERDUE, // Mark as overdue after refund
  //           payments: [...invoice.payments, refund],
  //           updatedAt: new Date()
  //         };

  //         const invoices = this.invoices().map(inv => 
  //           inv.id === invoice.id ? updatedInvoice : inv
  //         );
  //         this.invoices.set(invoices);
  //         this.invoicesSubject.next(invoices);
  //         this.storageService.setItem('invoices', invoices);
  //       }

  //       // Add refund to payments list
  //       const payments = [...this.payments(), refund];
  //       this.payments.set(payments);
  //       this.paymentsSubject.next(payments);
  //       this.storageService.setItem('payments', payments);

  //       observer.next(refund);
  //       observer.complete();
  //     }, 1000);
  //   });
  // }

  getRevenueReport(startDate: Date, endDate: Date): { totalRevenue: number; paymentMethodBreakdown: Record<PaymentMethod, number> } {
    const payments = this.payments().filter(payment => {
      const paymentDate = new Date(payment.processedAt);
      return paymentDate >= startDate && paymentDate <= endDate && payment.status === PaymentStatus.COMPLETED;
    });

    const totalRevenue = payments.reduce((sum, payment) => sum + payment.amount, 0);
    
    const paymentMethodBreakdown = payments.reduce((breakdown, payment) => {
      breakdown[payment.method] = (breakdown[payment.method] || 0) + payment.amount;
      return breakdown;
    }, {} as Record<PaymentMethod, number>);

    return { totalRevenue, paymentMethodBreakdown };
  }

  // getOutstandingInvoices(): Invoice[] {
  //   return this.invoices().filter(invoice => 
  //     invoice.status !== InvoiceStatus.PAID && 
  //     invoice.status !== InvoiceStatus.CANCELLED &&
  //     invoice.balance > 0
  //   );
  // }

  // getOverdueInvoices(): Invoice[] {
  //   const today = new Date();
  //   return this.invoices().filter(invoice => 
  //     invoice.status === InvoiceStatus.OVERDUE ||
  //     (invoice.dueDate < today && invoice.balance > 0)
  //   );
  // }

  createLineItem(description: string, quantity: number, unitPrice: number, category: LineItemCategory, taxable: boolean = true) {
    return {
      id: this.storageService.generateId(),
      description,
      quantity,
      unitPrice,
      totalPrice: quantity * unitPrice,
      category,
      taxable
    };
  }
}
