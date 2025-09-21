import { Injectable, signal } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { 
  OccupancyReport, 
  RevenueReport, 
  GuestReport, 
  CheckInReport, 
  CheckOutReport, 
  ReportFilters,
  DashboardMetrics
} from '../models';
import { StorageService } from './storage.service';
import { RoomService } from './room.service';
import { ReservationService } from './reservation.service';
import { GuestService } from './guest.service';
import { BillingService } from './billing.service';
import { HousekeepingService } from './housekeeping.service';

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private reportsSubject = new BehaviorSubject<any[]>([]);
  public reports$ = this.reportsSubject.asObservable();

  // Signals for reactive state
  public reports = signal<any[]>([]);

  constructor(
    private storageService: StorageService,
    private roomService: RoomService,
    private reservationService: ReservationService,
    private guestService: GuestService,
    private billingService: BillingService,
    private housekeepingService: HousekeepingService
  ) {
    this.initializeData();
  }

  private initializeData(): void {
    this.reports.set([]);
    this.reportsSubject.next([]);
  }

  // Occupancy Reports
  getOccupancyReport(filters: ReportFilters): Observable<OccupancyReport[]> {
    return new Observable(observer => {
      setTimeout(() => {
        const reports: OccupancyReport[] = [];
        const { startDate, endDate, groupBy = 'day' } = filters;
        
        const currentDate = new Date(startDate);
        const end = new Date(endDate);
        
        while (currentDate <= end) {
          const report = this.calculateDailyOccupancy(currentDate);
          reports.push(report);
          
          // Increment date based on groupBy
          if (groupBy === 'day') {
            currentDate.setDate(currentDate.getDate() + 1);
          } else if (groupBy === 'week') {
            currentDate.setDate(currentDate.getDate() + 7);
          } else if (groupBy === 'month') {
            currentDate.setMonth(currentDate.getMonth() + 1);
          } else if (groupBy === 'year') {
            currentDate.setFullYear(currentDate.getFullYear() + 1);
          }
        }
        
        observer.next(reports);
        observer.complete();
      }, 500);
    });
  }

  private calculateDailyOccupancy(date: Date): OccupancyReport {
    const rooms = this.roomService.rooms();
    const reservations = this.reservationService.getReservationsByDateRange(date, date);
    console.log('Reservations for date', date, reservations);
    const totalRooms = rooms.length;
    const occupiedRooms = reservations.filter(reservation => {
      const checkIn = new Date(reservation.checkIn);
      const checkOut = new Date(reservation.checkOut);
      return date >= checkIn && date < checkOut && 
             (reservation.status === 'checked_in' || reservation.status === 'confirmed');
    }).length;
    
    const availableRooms = totalRooms - occupiedRooms;
    const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;
    
    const revenue = reservations.reduce((sum, reservation) => {
      const checkIn = new Date(reservation.checkIn);
      const checkOut = new Date(reservation.checkOut);
      if (date >= checkIn && date < checkOut) {
        return sum + (reservation.totalAmount / Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)));
      }
      return sum;
    }, 0);
    
    const averageDailyRate = occupiedRooms > 0 ? revenue / occupiedRooms : 0;
    const revenuePerAvailableRoom = totalRooms > 0 ? revenue / totalRooms : 0;
    
    return {
      date: new Date(date),
      totalRooms,
      occupiedRooms,
      availableRooms,
      occupancyRate,
      revenue,
      averageDailyRate,
      revenuePerAvailableRoom
    };
  }

  // Revenue Reports
  getRevenueReport(filters: ReportFilters): Observable<RevenueReport> {
    return new Observable(observer => {
      setTimeout(() => {
        const { startDate, endDate } = filters;
        const revenueData = this.billingService.getRevenueReport(startDate, endDate);
        
        const report: RevenueReport = {
          period: `${startDate.toDateString()} - ${endDate.toDateString()}`,
          totalRevenue: revenueData.totalRevenue,
          roomRevenue: revenueData.totalRevenue * 0.8, // Assume 80% room revenue
          serviceRevenue: revenueData.totalRevenue * 0.2, // Assume 20% service revenue
          taxAmount: revenueData.totalRevenue * 0.1, // Assume 10% tax
          netRevenue: revenueData.totalRevenue * 0.9, // After tax
          averageDailyRate: 0, // Would be calculated from actual data
          revenuePerAvailableRoom: 0 // Would be calculated from actual data
        };
        
        observer.next(report);
        observer.complete();
      }, 500);
    });
  }

  // Guest Reports
  getGuestReport(filters: ReportFilters): Observable<GuestReport> {
    return new Observable(observer => {
      setTimeout(() => {
        const guests = this.guestService.guests();
        const { startDate, endDate } = filters;
        
        // Filter guests by creation date within the period
        const periodGuests = guests.filter(guest => {
          const createdDate = new Date(guest.createdAt);
          return createdDate >= startDate && createdDate <= endDate;
        });
        
        const newGuests = periodGuests.length;
        const returningGuests = guests.filter(guest => guest.totalStays > 1).length;
        const totalGuests = guests.length;
        
        const averageLengthOfStay = guests.length > 0 
          ? guests.reduce((sum, guest) => sum + guest.totalStays, 0) / guests.length 
          : 0;
        
        const guestSatisfaction = 4.5; // Mock data - would come from actual ratings
        
        const loyaltyTierDistribution = guests.reduce((dist, guest) => {
          dist[guest.loyaltyTier] = (dist[guest.loyaltyTier] || 0) + 1;
          return dist;
        }, {} as Record<string, number>);
        
        const report: GuestReport = {
          period: `${startDate.toDateString()} - ${endDate.toDateString()}`,
          totalGuests,
          newGuests,
          returningGuests,
          averageLengthOfStay,
          guestSatisfaction,
          loyaltyTierDistribution
        };
        
        observer.next(report);
        observer.complete();
      }, 500);
    });
  }

  // Check-in Reports
  getCheckInReport(date: Date): Observable<CheckInReport> {
    return new Observable(observer => {
      this.reservationService.getUpcomingCheckIns(1).subscribe(upcomingCheckIns => {
        const expectedCheckIns = upcomingCheckIns.length;
        const actualCheckIns = upcomingCheckIns.filter((reservation: any) => 
          reservation.status === 'checked_in'
        ).length;
        const pendingCheckIns = expectedCheckIns - actualCheckIns;
        const noShows = upcomingCheckIns.filter((reservation: any) => 
          reservation.status === 'no_show'
        ).length;
        
        const report: CheckInReport = {
          date: new Date(date),
          expectedCheckIns,
          actualCheckIns,
          pendingCheckIns,
          noShows,
          earlyCheckIns: 0, // Would be calculated from actual data
          lateCheckIns: 0 // Would be calculated from actual data
        };
        
        observer.next(report);
        observer.complete();
      });
    });
  }

  // Check-out Reports
  getCheckOutReport(date: Date): Observable<CheckOutReport> {
    return new Observable(observer => {
      this.reservationService.getUpcomingCheckOuts(1).subscribe(upcomingCheckOuts => {
        const expectedCheckOuts = upcomingCheckOuts.length;
        const actualCheckOuts = upcomingCheckOuts.filter((reservation: any) => 
          reservation.status === 'checked_out'
        ).length;
        const pendingCheckOuts = expectedCheckOuts - actualCheckOuts;
        
        const report: CheckOutReport = {
          date: new Date(date),
          expectedCheckOuts,
          actualCheckOuts,
          pendingCheckOuts,
          earlyCheckOuts: 0, // Would be calculated from actual data
          lateCheckOuts: 0, // Would be calculated from actual data
          extendedStays: 0 // Would be calculated from actual data
        };
        
        observer.next(report);
        observer.complete();
      });
    });
  }

  // Dashboard Metrics
  getDashboardMetrics(): Observable<DashboardMetrics> {
    return new Observable(observer => {
      const today = new Date();
      const todayOccupancy = this.calculateDailyOccupancy(today);
      const maintenanceIssues = this.housekeepingService.getMaintenanceIssuesCount();
      const pendingTasks = this.housekeepingService.getPendingTasksCount();
      
      // Calculate monthly metrics
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      const monthlyRevenue = this.billingService.getRevenueReport(monthStart, monthEnd).totalRevenue;
      const monthlyOccupancy = this.calculateMonthlyOccupancy(monthStart, monthEnd);
      
      // Get upcoming check-ins and check-outs
      this.reservationService.getUpcomingCheckIns(7).subscribe(upcomingCheckIns => {
        this.reservationService.getUpcomingCheckOuts(7).subscribe(upcomingCheckOuts => {
          const metrics: DashboardMetrics = {
            todayOccupancy: todayOccupancy.occupancyRate,
            todayRevenue: todayOccupancy.revenue,
            upcomingCheckIns: upcomingCheckIns.length,
            upcomingCheckOuts: upcomingCheckOuts.length,
            maintenanceIssues,
            pendingTasks,
            monthlyRevenue,
            monthlyOccupancy
          };
          
          observer.next(metrics);
          observer.complete();
        });
      });
    });
  }

  private calculateMonthlyOccupancy(startDate: Date, endDate: Date): number {
    const rooms = this.roomService.rooms();
    const reservations = this.reservationService.getReservationsByDateRange(startDate, endDate);
    
    const totalRoomDays = rooms.length * Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const occupiedRoomDays = reservations.reduce((sum, reservation) => {
      const checkIn = new Date(reservation.checkIn);
      const checkOut = new Date(reservation.checkOut);
      const overlapStart = new Date(Math.max(checkIn.getTime(), startDate.getTime()));
      const overlapEnd = new Date(Math.min(checkOut.getTime(), endDate.getTime()));
      const overlapDays = Math.max(0, Math.ceil((overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24)));
      return sum + overlapDays;
    }, 0);
    
    return totalRoomDays > 0 ? (occupiedRoomDays / totalRoomDays) * 100 : 0;
  }

  // Export functionality
  exportReport(reportData: any[], format: 'csv' | 'pdf' | 'excel'): Observable<string> {
    return new Observable(observer => {
      setTimeout(() => {
        // Mock export functionality
        const exportData = JSON.stringify(reportData, null, 2);
        const blob = new Blob([exportData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        observer.next(url);
        observer.complete();
      }, 1000);
    });
  }
}
