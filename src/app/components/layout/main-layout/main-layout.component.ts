import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { AuthService } from '../../../services/auth.service';
import { UserRole, User } from '../../../models';

interface NavigationItem {
  label: string;
  icon: string;
  route: string;
  roles: UserRole[];
  badge?: number;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    MatSidenavModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
    MatBadgeModule
  ],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent implements OnInit {
  public isSidenavOpen = signal(true);
  public isMobile = signal(false);
  public currentUser = signal<User | null>(null);
  public userRole = signal<UserRole | null>(null);

  public navigationItems: NavigationItem[] = [
    {
      label: 'Dashboard',
      icon: 'dashboard',
      route: '/dashboard',
      roles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.MANAGER, UserRole.HOUSEKEEPING, UserRole.ACCOUNTANT]
    },
    {
      label: 'Rooms',
      icon: 'hotel',
      route: '/rooms',
      roles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.HOUSEKEEPING]
    },
    {
      label: 'Reservations',
      icon: 'calendar_today',
      route: '/reservations',
      roles: [UserRole.ADMIN, UserRole.RECEPTIONIST]
    },
    {
      label: 'Guests',
      icon: 'people',
      route: '/guests',
      roles: [UserRole.ADMIN, UserRole.RECEPTIONIST]
    },
    {
      label: 'Billing',
      icon: 'receipt',
      route: '/billing',
      roles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.ACCOUNTANT]
    },
    {
      label: 'Housekeeping',
      icon: 'cleaning_services',
      route: '/housekeeping',
      roles: [UserRole.ADMIN, UserRole.HOUSEKEEPING]
    },
    {
      label: 'Reports',
      icon: 'analytics',
      route: '/reports',
      roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT]
    },
    {
      label: 'Settings',
      icon: 'settings',
      route: '/settings',
      roles: [UserRole.ADMIN]
    }
  ];

  public filteredNavigationItems: NavigationItem[] = [];

  constructor(
    private authService: AuthService,
    public router: Router,
    private breakpointObserver: BreakpointObserver
  ) {}

  ngOnInit(): void {
    // Initialize user data
    this.currentUser.set(this.authService.currentUser());
    this.userRole.set(this.authService.userRole());

    this.breakpointObserver.observe([
      Breakpoints.Handset,
      Breakpoints.Tablet
    ]).subscribe(result => {
      this.isMobile.set(result.matches);
      if (result.matches) {
        this.isSidenavOpen.set(false);
      }
    });

    this.filterNavigationItems();
  }

  private filterNavigationItems(): void {
    const userRole = this.userRole();
    if (userRole) {
      this.filteredNavigationItems = this.navigationItems.filter(item => 
        item.roles.includes(userRole)
      );
    }
  }

  public toggleSidenav(): void {
    this.isSidenavOpen.set(!this.isSidenavOpen());
  }

  public onSidenavClosed(): void {
    this.isSidenavOpen.set(false);
  }

  public logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  public navigateTo(route: string): void {
    this.router.navigate([route]);
    if (this.isMobile()) {
      this.isSidenavOpen.set(false);
    }
  }

  // public hasPermission(resource: string, action: string): boolean {
  //   return this.authService.hasPermission(resource, action);
  // }

  public getCurrentPageTitle(): string {
    const currentRoute = this.router.url;
    const item = this.navigationItems.find(nav => nav.route === currentRoute);
    return item ? item.label : 'Hotel PMS';
  }
}
