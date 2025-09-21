export interface OccupancyReport {
  date: Date;
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  occupancyRate: number;
  revenue: number;
  averageDailyRate: number;
  revenuePerAvailableRoom: number;
}

export interface RevenueReport {
  period: string;
  totalRevenue: number;
  roomRevenue: number;
  serviceRevenue: number;
  taxAmount: number;
  netRevenue: number;
  averageDailyRate: number;
  revenuePerAvailableRoom: number;
}

export interface GuestReport {
  period: string;
  totalGuests: number;
  newGuests: number;
  returningGuests: number;
  averageLengthOfStay: number;
  guestSatisfaction: number;
  loyaltyTierDistribution: Record<string, number>;
}

export interface CheckInReport {
  date: Date;
  expectedCheckIns: number;
  actualCheckIns: number;
  pendingCheckIns: number;
  noShows: number;
  earlyCheckIns: number;
  lateCheckIns: number;
}

export interface CheckOutReport {
  date: Date;
  expectedCheckOuts: number;
  actualCheckOuts: number;
  pendingCheckOuts: number;
  earlyCheckOuts: number;
  lateCheckOuts: number;
  extendedStays: number;
}

export interface ReportFilters {
  startDate: Date;
  endDate: Date;
  roomType?: string;
  floor?: number;
  status?: string;
  groupBy?: 'day' | 'week' | 'month' | 'year';
}

export interface DashboardMetrics {
  todayOccupancy: number;
  todayRevenue: number;
  upcomingCheckIns: number;
  upcomingCheckOuts: number;
  maintenanceIssues: number;
  pendingTasks: number;
  monthlyRevenue: number;
  monthlyOccupancy: number;
}
