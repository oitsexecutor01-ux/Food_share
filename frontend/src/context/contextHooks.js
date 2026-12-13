import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);
export const FoodContext = createContext(null);
export const NotificationContext = createContext(null);

export function getDashboardPath(role) {
  return role === 'Admin' ? '/admin' : '/dashboard';
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}

export function useFood() {
  const ctx = useContext(FoodContext);
  if (!ctx) {
    throw new Error('useFood must be used inside a FoodProvider');
  }
  return ctx;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside a NotificationProvider');
  }
  return ctx;
}
