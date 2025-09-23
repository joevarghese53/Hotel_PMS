import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    loadComponent: () => import('./components/layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    canActivate: [AuthGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },    
      {
        path: 'rooms',
        loadComponent: () => import('./components/rooms/rooms.component').then(m => m.RoomsComponent),
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'receptionist', 'housekeeping'] }
      },
      {
        path: 'reservations',
        loadComponent: () => import('./components/reservations/reservations.component').then(m => m.ReservationsComponent),
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'receptionist'] }
      },
      {
        path: 'guests',
        loadComponent: () => import('./components/guests/guests.component').then(m => m.GuestsComponent),
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'receptionist'] }
      },
      {
        path: 'billing',
        loadComponent: () => import('./components/billing/billing.component').then(m => m.BillingComponent),
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'receptionist', 'accountant'] }
      },
      {
        path: 'housekeeping',
        loadComponent: () => import('./components/housekeeping/housekeeping.component').then(m => m.HousekeepingComponent),
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'housekeeping'] }
      },
      {
        path: 'reports',
        loadComponent: () => import('./components/reports/reports.component').then(m => m.ReportsComponent),
        canActivate: [RoleGuard],
        data: { roles: ['admin', 'manager', 'accountant'] }
      },
      {
        path: 'settings',
        loadComponent: () => import('./components/settings/settings.component').then(m => m.SettingsComponent),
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