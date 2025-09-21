import { Injectable, signal, computed } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { User, UserRole, LoginRequest, AuthResponse, ROLE_PERMISSIONS } from '../models';
import { StorageService } from './storage.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  
  // Signals for reactive state
  public isAuthenticated = signal(false);
  public currentUser = signal<User | null>(null);
  public userRole = computed(() => this.currentUser()?.role || null);
  public permissions = computed(() => {
    const role = this.userRole();
    return role ? ROLE_PERMISSIONS[role] : [];
  });

  constructor(private storageService: StorageService) {
    this.initializeAuth();
  }

  private initializeAuth(): void {
    const savedUser = this.storageService.getItem<User>('currentUser');
    if (savedUser) {
      this.setCurrentUser(savedUser);
    }
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return new Observable(observer => {
      // Simulate API call - in real app, this would be an HTTP request
      setTimeout(() => {
        // Mock authentication - in production, validate against backend
        const mockUser: User = {
          id: this.storageService.generateId(),
          username: credentials.username,
          email: credentials.username + '@hotel.com',
          firstName: 'John',
          lastName: 'Doe',
          role: credentials.username === 'admin' ? UserRole.ADMIN : UserRole.RECEPTIONIST,
          isActive: true,
          lastLogin: new Date(),
          createdAt: new Date(),
          updatedAt: new Date()
        };

        const authResponse: AuthResponse = {
          user: mockUser,
          token: 'mock_jwt_token_' + Date.now(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
        };

        this.setCurrentUser(mockUser);
        this.storageService.setItem('authToken', authResponse.token);
        observer.next(authResponse);
        observer.complete();
      }, 1000);
    });
  }

  logout(): void {
    this.storageService.removeItem('currentUser');
    this.storageService.removeItem('authToken');
    this.setCurrentUser(null);
  }

  private setCurrentUser(user: User | null): void {
    this.currentUserSubject.next(user);
    this.currentUser.set(user);
    this.isAuthenticated.set(!!user);
    
    if (user) {
      this.storageService.setItem('currentUser', user);
    }
  }

  hasPermission(resource: string, action: string): boolean {
    const userPermissions = this.permissions();
    return userPermissions.some(permission => 
      permission.resource === resource && 
      permission.actions.includes(action)
    );
  }

  hasRole(role: UserRole): boolean {
    return this.userRole() === role;
  }

  isAdmin(): boolean {
    return this.hasRole(UserRole.ADMIN);
  }

  isReceptionist(): boolean {
    return this.hasRole(UserRole.RECEPTIONIST);
  }

  isManager(): boolean {
    return this.hasRole(UserRole.MANAGER);
  }

  isHousekeeping(): boolean {
    return this.hasRole(UserRole.HOUSEKEEPING);
  }

  isAccountant(): boolean {
    return this.hasRole(UserRole.ACCOUNTANT);
  }
}
