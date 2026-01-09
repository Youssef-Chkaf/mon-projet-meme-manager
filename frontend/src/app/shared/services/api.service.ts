import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // Méthodes HTTP de base
  get<T>(endpoint: string, params?: any): Observable<T> {
    const url = `${environment.directusApiUrl}/${endpoint}`;
    return this.http.get<T>(url, { params, headers: this.getHeaders() });
  }

  post<T>(endpoint: string, data: any): Observable<T> {
    const url = `${environment.directusApiUrl}/${endpoint}`;
    return this.http.post<T>(url, data, { headers: this.getHeaders() });
  }

  patch<T>(endpoint: string, data: any): Observable<T> {
    const url = `${environment.directusApiUrl}/${endpoint}`;
    return this.http.patch<T>(url, data, { headers: this.getHeaders() });
  }

  delete<T>(endpoint: string): Observable<T> {
    const url = `${environment.directusApiUrl}/${endpoint}`;
    return this.http.delete<T>(url, { headers: this.getHeaders() });
  }

  // Upload de fichiers pour Directus
  uploadFile(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    const url = `${environment.directusUrl}/files`;
    return this.http.post(url, formData, { headers: this.getAuthHeader() });
  }

  // Obtenir l'URL d'un asset Directus avec transformations
  getAssetUrl(fileId: string, transforms?: string): string {
    const baseUrl = `${environment.directusAssetsUrl}/${fileId}`;
    return transforms ? `${baseUrl}?${transforms}` : baseUrl;
  }

  // Headers avec token (optionnel si non authentifié)
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('directus_token');
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  // Headers auth uniquement (pour upload de fichiers)
  private getAuthHeader(): HttpHeaders {
    const token = localStorage.getItem('directus_token');
    let headers = new HttpHeaders();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }
}
