import { FormControl } from "@angular/forms";

export interface LoginForm {
  username: FormControl<string>;
  password: FormControl<string>;
}

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  ADMIN = 'admin',
  RECEPTIONIST = 'receptionist',
  HOUSEKEEPING = 'housekeeping',
  MANAGER = 'manager',
  ACCOUNTANT = 'accountant'
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  expiresAt: Date;
}

export interface Permission {
  resource: string;
  actions: string[];
}

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.ADMIN]: [
    { resource: 'users', actions: ['create', 'read', 'update', 'delete'] },
    { resource: 'rooms', actions: ['create', 'read', 'update', 'delete'] },
    { resource: 'reservations', actions: ['create', 'read', 'update', 'delete'] },
    { resource: 'guests', actions: ['create', 'read', 'update', 'delete'] },
    { resource: 'billing', actions: ['create', 'read', 'update', 'delete'] },
    { resource: 'reports', actions: ['read'] },
    { resource: 'housekeeping', actions: ['create', 'read', 'update', 'delete'] }
  ],
  [UserRole.RECEPTIONIST]: [
    { resource: 'rooms', actions: ['read'] },
    { resource: 'reservations', actions: ['create', 'read', 'update'] },
    { resource: 'guests', actions: ['create', 'read', 'update'] },
    { resource: 'billing', actions: ['create', 'read', 'update'] }
  ],
  [UserRole.HOUSEKEEPING]: [
    { resource: 'rooms', actions: ['read', 'update'] },
    { resource: 'reservations', actions: ['read'] },
    { resource: 'housekeeping', actions: ['create', 'read', 'update'] }
  ],
  [UserRole.MANAGER]: [
    { resource: 'rooms', actions: ['read', 'update'] },
    { resource: 'reservations', actions: ['read', 'update'] },
    { resource: 'guests', actions: ['read', 'update'] },
    { resource: 'billing', actions: ['read', 'update'] },
    { resource: 'reports', actions: ['read'] }
  ],
  [UserRole.ACCOUNTANT]: [
    { resource: 'billing', actions: ['create', 'read', 'update', 'delete'] },
    { resource: 'reports', actions: ['read'] }
  ]
};
