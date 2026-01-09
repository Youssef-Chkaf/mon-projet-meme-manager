import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';

import { environment } from '../../../environments/environment';
// Correction des imports
import { AuthResponse, LoginData, RegisterData, User } from '../interfaces/user';
import { DirectusSingleResponse } from '../interfaces/directus'; // <-- Le chemin correct est '../interfaces/directus'

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);

  public currentUser$ = this.currentUserSubject.asObservable();
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor() {
    this.checkAuthState();
  }

  private checkAuthState(): void {
    const token = this.getToken();
    const user = this.getCurrentUser();

    if (token && user) {
      this.currentUserSubject.next(user);
      this.isAuthenticatedSubject.next(true);
    }
  }

  async login(credentials: LoginData): Promise<AuthResponse> {
    const response: any = await this.http.post(`${environment.directusAuthUrl}/login`, credentials).toPromise();
    
    // Stocker les tokens d'abord
    localStorage.setItem('directus_token', response.data.access_token);
    localStorage.setItem('directus_refresh_token', response.data.refresh_token);
    
    // Récupérer les infos utilisateur avec le nouveau token
    const user = await this.fetchCurrentUser(response.data.access_token);
    
    // Stocker l'utilisateur et mettre à jour les subjects
    localStorage.setItem('directus_user', JSON.stringify(user));
    this.currentUserSubject.next(user);
    this.isAuthenticatedSubject.next(true);
    
    return { ...response.data, user };
  }

  async register(userData: RegisterData): Promise<User> {
    const payload = {
      first_name: userData.first_name,
      last_name: userData.last_name,
      email: userData.email,
      password: userData.password,
      role: userData.role
    };

    try {
      // On autorise la réponse à être null
      const response = await firstValueFrom(
        this.http.post<DirectusSingleResponse<User> | null>(`${environment.directusUrl}/users`, payload)
      );
      console.log('✅ [DEBUG] Inscription réussie via /users');

      // CORRECTION : Si la réponse est null (204 No Content), on gère le cas manuellement
      if (!response) {
        console.warn('⚠️ [DEBUG] Réponse vide (204). L\'utilisateur a été créé mais Directus n\'a pas renvoyé les données (Permissions de lecture manquantes ?).');
        // On retourne un objet utilisateur temporaire pour permettre à l'app de continuer
        return {
          id: 'created-id',
          email: userData.email,
          first_name: userData.first_name,
          last_name: userData.last_name,
          date_created: new Date().toISOString()
        } as User;
      }

      return response.data;
    } catch (error: any) {
      console.error('❌ [DEBUG] Erreur sur /users:', error);
      throw error;
    }
  }

  loginWithGithub(): void {
    const redirect = `${environment.appUrl}/auth/callback`;
    const url = `${environment.directusAuthUrl}/login/github?redirect=${encodeURIComponent(redirect)}`;
    window.location.href = url;
  }

  async handleOAuthCallback(params: Record<string, string | undefined>): Promise<void> {
    const accessToken = params['access_token'];
    const refreshToken = params['refresh_token'];

    if (!accessToken || !refreshToken) throw new Error('Réponse OAuth incomplète.');

    localStorage.setItem('directus_token', accessToken);
    localStorage.setItem('directus_refresh_token', refreshToken);

    const user = await this.fetchCurrentUser(accessToken);

    localStorage.setItem('directus_user', JSON.stringify(user));
    this.currentUserSubject.next(user);
    this.isAuthenticatedSubject.next(true);
  }

  public getToken(): string | null {
    return localStorage.getItem('directus_token');
  }

  // V-- 3. AJOUTEZ CETTE MÉTHODE --V
  logout(): void {
    localStorage.removeItem('directus_token');
    localStorage.removeItem('directus_refresh_token');
    localStorage.removeItem('directus_user');

    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);

    // Rediriger vers la galerie (ou la page de login)
    this.router.navigate(['/gallery']);
  }

  public getCurrentUser(): User | null {
    const raw = localStorage.getItem('directus_user');
    if (!raw) return null;

    try {
      return JSON.parse(raw) as User;
    } catch {
      localStorage.removeItem('directus_user');
      return null;
    }
  }

  private handleAuthSuccess(data: AuthResponse): void {
    localStorage.setItem('directus_token', data.access_token);
    localStorage.setItem('directus_refresh_token', data.refresh_token);
    localStorage.setItem('directus_user', JSON.stringify(data.user));

    this.currentUserSubject.next(data.user);
    this.isAuthenticatedSubject.next(true);
  }

  private async fetchCurrentUser(token?: string): Promise<User> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token ?? this.getToken() ?? ''}`
    });

    const response = await firstValueFrom(
      this.http.get<DirectusSingleResponse<User>>(`${environment.directusUrl}/users/me`, { headers })
    );

    return response.data;
  }

  async updateUser(data: Partial<User>): Promise<User> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    const response = await firstValueFrom(
      this.http.patch<DirectusSingleResponse<User>>(`${environment.directusUrl}/users/me`, data, { headers })
    );

    // Mettre à jour le local storage et le subject
    const updatedUser = response.data;
    localStorage.setItem('directus_user', JSON.stringify(updatedUser));
    this.currentUserSubject.next(updatedUser);

    return updatedUser;
  }
}
