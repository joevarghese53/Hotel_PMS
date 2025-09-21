import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ReportService } from '../../services/report.service';
import { ReservationService } from '../../services/reservation.service';
import { HousekeepingService } from '../../services/housekeeping.service';
import { DashboardMetrics, ReservationSummary } from '../../models';

interface QuickAction {
  label: string;
  icon: string;
  route: string;
  color: string;
}

interface RecentActivity {
  type: 'checkin' | 'checkout' | 'reservation' | 'payment';
  description: string;
  time: Date;
  status: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatGridListModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatChipsModule,
    MatTooltipModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  public metrics = signal<DashboardMetrics | null>(null);
  public isLoading = signal(true);
  public upcomingCheckIns = signal<ReservationSummary[]>([]);
  public upcomingCheckOuts = signal<ReservationSummary[]>([]);
  public recentActivities = signal<RecentActivity[]>([]);

  public quickActions: QuickAction[] = [
    {
      label: 'New Reservation',
      icon: 'add_circle',
      route: '/reservations',
      color: 'primary'
    },
    {
      label: 'Check In',
      icon: 'login',
      route: '/reservations',
      color: 'accent'
    },
    {
      label: 'Check Out',
      icon: 'logout',
      route: '/reservations',
      color: 'warn'
    },
    {
      label: 'Room Status',
      icon: 'hotel',
      route: '/rooms',
      color: 'primary'
    },
    {
      label: 'Guest Search',
      icon: 'search',
      route: '/guests',
      color: 'accent'
    },
    {
      label: 'Generate Report',
      icon: 'analytics',
      route: '/reports',
      color: 'primary'
    }
  ];

  public displayedColumns: string[] = ['guestName', 'roomNumber', 'checkIn', 'status', 'actions'];

  constructor(
    private reportService: ReportService,
    private reservationService: ReservationService,
    private housekeepingService: HousekeepingService
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  private loadDashboardData(): void {
    this.isLoading.set(true);

    // Load metrics
    this.reportService.getDashboardMetrics().subscribe({
      next: (metrics: DashboardMetrics) => {
        this.metrics.set(metrics);
        this.isLoading.set(false);
      },
      error: (error: any) => {
        console.error('Error loading dashboard metrics:', error);
        this.isLoading.set(false);
      }
    });

    // Load upcoming check-ins
    this.reservationService.getUpcomingCheckIns(7).subscribe((reservations: any[]) => {
      this.upcomingCheckIns.set(reservations.map((r: any) => this.mapToReservationSummary(r)));
    });

    // Load upcoming check-outs
    this.reservationService.getUpcomingCheckOuts(7).subscribe((reservations: any[]) => {
      this.upcomingCheckOuts.set(reservations.map((r: any) => this.mapToReservationSummary(r)));
    });

    // Load recent activities (mock data for now)
    this.loadRecentActivities();
  }

  private mapToReservationSummary(reservation: any): ReservationSummary {
    return {
      id: reservation.id,
      guestName: 'Guest Name', // Would be fetched from guest service
      roomNumber: 'Room Number', // Would be fetched from room service
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
      status: reservation.status as any,
      totalAmount: reservation.totalAmount,
      confirmationNumber: reservation.confirmationNumber
    };
  }

  private loadRecentActivities(): void {
    // Mock recent activities - in real app, this would come from a service
    const activities: RecentActivity[] = [
      {
        type: 'checkin',
        description: 'John Smith checked into Room 101',
        time: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
        status: 'completed'
      },
      {
        type: 'reservation',
        description: 'New reservation created for Sarah Johnson',
        time: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        status: 'pending'
      },
      {
        type: 'payment',
        description: 'Payment received for Invoice #INV-20241221-001',
        time: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
        status: 'completed'
      },
      {
        type: 'checkout',
        description: 'Mike Wilson checked out of Room 205',
        time: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
        status: 'completed'
      }
    ];

    this.recentActivities.set(activities);
  }

  public getStatusColor(status: string): string {
    switch (status.toLowerCase()) {
      case 'confirmed':
      case 'completed':
        return 'primary';
      case 'pending':
        return 'accent';
      case 'cancelled':
        return 'warn';
      default:
        return 'basic';
    }
  }

  public getActivityIcon(type: string): string {
    switch (type) {
      case 'checkin':
        return 'login';
      case 'checkout':
        return 'logout';
      case 'reservation':
        return 'calendar_today';
      case 'payment':
        return 'payment';
      default:
        return 'info';
    }
  }

  public formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  public formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  }

  public refreshData(): void {
    this.loadDashboardData();
  }
}
