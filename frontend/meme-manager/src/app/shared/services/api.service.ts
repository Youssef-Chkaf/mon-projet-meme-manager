import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, Injector } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Observable, catchError, map, throwError } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthService } from './auth.service';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type ParamValue = string | number | boolean | Array<string | number | boolean> | null | undefined;

export interface ApiRequestOptions {
  method?: HttpMethod;
  body?: unknown;
  params?: Record<string, ParamValue>;
  headers?: Record<string, string>;
  baseUrl?: string;
  requiresAuth?: boolean;
  authToken?: string;
  responseType?: 'json' | 'blob';
  withCredentials?: boolean;
  handleDirectusData?: boolean;
}

export interface AssetTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'auto' | 'jpg' | 'png' | 'webp' | 'avif';
  fit?: 'cover' | 'contain';
}

export interface FormAlert {
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface DirectusResponse<T> {
  data: T;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly defaultBaseUrl = this.normalizeBaseUrl(environment.directusApiUrl);

  constructor(private http: HttpClient, private injector: Injector) {}

  requestApi<T>(endpoint: string, options: ApiRequestOptions = {}): Observable<T> {
    const url = this.buildUrl(endpoint, options.baseUrl ?? this.defaultBaseUrl);
    const method = options.method ?? 'GET';
    const headers = this.buildHeaders(options);
    const params = this.buildParams(options.params);
    const responseType = options.responseType ?? 'json';

    const httpOptions: Record<string, unknown> = {
      body: options.body ?? null,
      headers,
      params,
      withCredentials: options.withCredentials ?? false,
      responseType: responseType === 'blob' ? 'blob' : 'json'
    };

    const request$ = this.http
      .request<DirectusResponse<T> | T>(method, url, httpOptions as any)
      .pipe(catchError((error) => this.handleError(error)));

    if (options.handleDirectusData && responseType === 'json') {
      return request$.pipe(map((response) => (response as DirectusResponse<T>).data));
    }

    return request$ as Observable<T>;
  }

  uploadFile<T>(endpoint: string, file: File | Blob, extraData?: Record<string, string | number | boolean>, options: ApiRequestOptions = {}): Observable<T> {
    const formData = new FormData();
    formData.append('file', file);

    if (extraData) {
      Object.entries(extraData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });
    }

    return this.requestApi<T>(endpoint, {
      ...options,
      body: formData,
      method: options.method ?? 'POST'
    });
  }

  getAssetUrl(assetId: string, transforms?: AssetTransformOptions): string {
    if (!assetId) {
      return '';
    }

    const base = this.normalizeBaseUrl(environment.directusAssetsUrl);
    const url = `${base}/${assetId}`;
    return this.applyQueryParams(url, transforms);
  }

  applyQueryParams(url: string, params?: Record<string, ParamValue>): string {
    if (!params) {
      return url;
    }

    const httpParams = this.buildParams(params);
    const serialized = httpParams.toString();
    return serialized ? `${url}?${serialized}` : url;
  }

  setFormAlert(form: FormGroup, alert: FormAlert): void {
    const previousErrors = form.errors ?? {};
    form.setErrors({ ...previousErrors, __alert: alert });
  }

  clearFormAlert(form: FormGroup): void {
    if (!form.errors || !form.errors.__alert) {
      return;
    }

    const { __alert, ...rest } = form.errors;
    form.setErrors(Object.keys(rest).length ? rest : null);
  }

  getFormAlert(form: FormGroup): FormAlert | null {
    return form.errors?.__alert ?? null;
  }

  private buildHeaders(options: ApiRequestOptions): HttpHeaders {
    let headers = new HttpHeaders(options.headers ?? {});

    const bodyIsFormData = options.body instanceof FormData;
    if (!bodyIsFormData && !headers.has('Content-Type')) {
      headers = headers.set('Content-Type', 'application/json');
    }

    const shouldAttachAuth = options.requiresAuth ?? false;
    if (shouldAttachAuth) {
      const token = options.authToken ?? this.getAuthToken();
      if (token) {
        headers = headers.set('Authorization', `Bearer ${token}`);
      }
    }

    return headers;
  }

  private buildParams(params?: Record<string, ParamValue>): HttpParams {
    let httpParams = new HttpParams();

    if (!params) {
      return httpParams;
    }

    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null) {
        return;
      }

      if (Array.isArray(value)) {
        value.forEach((item) => {
          httpParams = httpParams.append(key, String(item));
        });
      } else {
        httpParams = httpParams.set(key, String(value));
      }
    });

    return httpParams;
  }

  private handleError(error: HttpErrorResponse) {
    const message = error.error?.message || error.statusText || 'Une erreur est survenue';
    const formattedError = {
      status: error.status,
      message,
      errors: error.error?.errors ?? error.error
    };

    return throwError(() => formattedError);
  }

  private buildUrl(endpoint: string, baseUrl: string): string {
    if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
      return endpoint;
    }

    const normalizedBase = this.normalizeBaseUrl(baseUrl);
    const sanitizedEndpoint = endpoint.replace(/^\/+/, '');
    return `${normalizedBase}/${sanitizedEndpoint}`;
  }

  private normalizeBaseUrl(url: string): string {
    return url.endsWith('/') ? url.slice(0, -1) : url;
  }

  private getAuthToken(): string | null {
    try {
      const authService = this.injector.get(AuthService);
      return authService?.getToken() ?? null;
    } catch {
      return null;
    }
  }
}
