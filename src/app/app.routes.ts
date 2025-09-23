import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { RoomsComponent } from './components/rooms/rooms.component';
import { ReservationsComponent } from './components/reservations/reservations.component';
import { GuestsComponent } from './components/guests/guests.component';
import { BillingComponent } from './components/billing/billing.component';
import { HousekeepingComponent } from './components/housekeeping/housekeeping.component';
import { ReportsComponent } from './components/reports/reports.component';
import { SettingsComponent } from './components/settings/settings.component';
import { MainLayoutComponent } from './components/layout/main-layout/main-layout.component';
import { LoginComponent } from './components/login/login.component';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        component: DashboardComponent
      },    
      {
        path: 'rooms',
        component: RoomsComponent,
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'receptionist', 'housekeeping'] }
      },
      {
        path: 'reservations',
        component: ReservationsComponent,
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'receptionist'] }
      },
      {
        path: 'guests',
        component: GuestsComponent,
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'receptionist'] }
      },
      {
        path: 'billing',
        component: BillingComponent,
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'receptionist', 'accountant'] }
      },
      {
        path: 'housekeeping',
        component: HousekeepingComponent,
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'housekeeping'] }
      },
      {
        path: 'reports',
        component: ReportsComponent,
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'manager', 'accountant'] }
      },
      {
        path: 'settings',
        component: SettingsComponent,
        canActivate: [RoleGuard],
        data: { roles: ['admin'] }
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];