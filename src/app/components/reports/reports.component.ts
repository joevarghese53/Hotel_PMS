import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ReportService } from '../../services/report.service';
import { BillingService } from '../../services/billing.service';
import { DashboardMetrics, OccupancyReport, RevenueReport, GuestReport, PaymentMethod } from '../../models';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTableModule,
    MatChipsModule,
    MatTooltipModule,
    MatSnackBarModule
  ],
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.scss']
})
export class ReportsComponent implements OnInit {
  public filterForm: FormGroup;
  public metrics = signal<DashboardMetrics | null>(null);
  public occupancy = signal<OccupancyReport[]>([]);
  public revenue = signal<RevenueReport | null>(null);
  public guests = signal<GuestReport | null>(null);
  public paymentBreakdown = signal<Record<string, number>>({});

  public displayedOccColumns = ['date', 'occupancyRate', 'revenue', 'adr', 'revpar'];

  constructor(
    private fb: FormBuilder,
    private reports: ReportService,
    private billing: BillingService,
    private snackBar: MatSnackBar
  ) {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    const end = new Date();
    this.filterForm = this.fb.group({
      startDate: [start, Validators.required],
      endDate: [end, Validators.required],
      groupBy: ['day', Validators.required]
    });
  }

  ngOnInit(): void {
    this.refreshMetrics();
    this.onApplyFilters();
  }

  public onApplyFilters(): void {
    if (this.filterForm.invalid) {
      this.snackBar.open('Select a valid date range', 'Close', { duration: 2500 });
      return;
    }
    const { startDate, endDate, groupBy } = this.filterForm.value as any;
    if (new Date(startDate) > new Date(endDate)) {
      this.snackBar.open('Start date must be before end date', 'Close', { duration: 2500 });
      return;
    }
    // Occupancy
    this.reports.getOccupancyReport({ startDate, endDate, groupBy }).subscribe(data => this.occupancy.set(data));
    // Revenue summary
    this.reports.getRevenueReport({ startDate, endDate, groupBy }).subscribe(rep => this.revenue.set(rep));
    // Guest
    this.reports.getGuestReport({ startDate, endDate, groupBy }).subscribe(rep => this.guests.set(rep));
    // Payment breakdown directly from billing service
    const breakdown = this.billing.getRevenueReport(startDate, endDate).paymentMethodBreakdown;
    
    this.paymentBreakdown.set(breakdown as Record<string, number>);
  }

  public refreshMetrics(): void {
    this.reports.getDashboardMetrics().subscribe(m => this.metrics.set(m));
  }

  public formatCurrency(v: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v || 0);
  }

  public exportOccupancy(): void {
    const data = this.occupancy();
    this.reports.exportReport(data as any[], 'csv').subscribe(url => {
      // For now this returns a JSON blob URL; open it in a new tab
      window.open(url, '_blank');
      this.snackBar.open('Export generated (JSON preview).', 'Close', { duration: 2500 });
    });
  }
}
