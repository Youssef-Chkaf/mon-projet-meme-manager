import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthResponse, LoginData, RegisterData, User } from '../interfaces/user';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private static readonly TOKEN_KEY = 'directus_token';
  private static readonly REFRESH_KEY = 'directus_refresh_token';
  private static readonly USER_KEY = 'directus_user';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  private refreshTimer?: number;

  readonly currentUser$ = this.currentUserSubject.asObservable();
  readonly isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor(private api: ApiService) {
    this.restoreSession();
  }

  login(credentials: LoginData): Observable<User> {
    return this.api
      .requestApi<AuthResponse>('login', {
        baseUrl: environment.directusAuthUrl,
        method: 'POST',
        body: credentials,
        handleDirectusData: true
      })
      .pipe(switchMap((response) => this.handleAuthSuccess(response)));
  }

  register(payload: RegisterData): Observable<User> {
    return this.api
      .requestApi<AuthResponse>('register', {
        baseUrl: environment.directusAuthUrl,
        method: 'POST',
        body: payload,
        handleDirectusData: true
      })
      .pipe(switchMap((response) => this.handleAuthSuccess(response)));
  }

  refreshAccessToken(): Observable<void> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('Aucun jeton de rafraîchissement disponible'));
    }

    return this.api
      .requestApi<AuthResponse>('refresh', {
        baseUrl: environment.directusAuthUrl,
        method: 'POST',
        body: { refresh_token: refreshToken },
        handleDirectusData: true
      })
      .pipe(
        tap((response) => this.persistTokens(response)),
        map(() => void 0)
      );
  }

  fetchProfile(): Observable<User> {
    return this.api
      .requestApi<User>('users/me', {
        baseUrl: environment.directusUrl,
        method: 'GET',
        requiresAuth: true,
        handleDirectusData: true
      })
      .pipe(tap((user) => this.setCurrentUser(user)));
  }

  logout(): void {
    this.clearSession();
  }

  getToken(): string | null {
    return localStorage.getItem(AuthService.TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(AuthService.REFRESH_KEY);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  private handleAuthSuccess(response: AuthResponse): Observable<User> {
    this.persistTokens(response);

    if (response.user) {
      this.setCurrentUser(response.user);
      return of(response.user);
    }

    return this.fetchProfile().pipe(
      catchError((error) => {
        this.clearSession();
        return throwError(() => error);
      })
    );
  }

  private persistTokens(response: AuthResponse): void {
    localStorage.setItem(AuthService.TOKEN_KEY, response.access_token);
    if (response.refresh_token) {
      localStorage.setItem(AuthService.REFRESH_KEY, response.refresh_token);
    } else {
      localStorage.removeItem(AuthService.REFRESH_KEY);
    }

    this.isAuthenticatedSubject.next(true);
    this.scheduleRefresh(response.expires);
  }

  private setCurrentUser(user: User | null): void {
    if (user) {
      localStorage.setItem(AuthService.USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AuthService.USER_KEY);
    }

    this.currentUserSubject.next(user);
  }

  private restoreSession(): void {
    const token = this.getToken();
    if (!token) {
      return;
    }

    const storedUser = localStorage.getItem(AuthService.USER_KEY);
    if (storedUser) {
      try {
        this.currentUserSubject.next(JSON.parse(storedUser));
        this.isAuthenticatedSubject.next(true);
      } catch {
        localStorage.removeItem(AuthService.USER_KEY);
      }
    } else {
      this.isAuthenticatedSubject.next(true);
      this.fetchProfile().subscribe({
        next: () => void 0,
        error: () => this.clearSession()
      });
    }
  }

  private scheduleRefresh(expiresInSeconds?: number): void {
    if (!expiresInSeconds || typeof window === 'undefined') {
      return;
    }

    if (this.refreshTimer) {
      window.clearTimeout(this.refreshTimer);
    }

    const refreshDelay = Math.max((expiresInSeconds - 60) * 1000, 5_000);

    this.refreshTimer = window.setTimeout(() => {
      this.refreshAccessToken().subscribe({
        next: () => void 0,
        error: () => this.clearSession()
      });
    }, refreshDelay);
  }

  private clearSession(): void {
    if (this.refreshTimer && typeof window !== 'undefined') {
      window.clearTimeout(this.refreshTimer);
      this.refreshTimer = undefined;
    }

    localStorage.removeItem(AuthService.TOKEN_KEY);
    localStorage.removeItem(AuthService.REFRESH_KEY);
    this.setCurrentUser(null);
    this.isAuthenticatedSubject.next(false);
  }
}
