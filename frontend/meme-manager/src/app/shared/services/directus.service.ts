import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Meme } from '../interfaces/meme';
import { Tag } from '../interfaces/tag';
import { ApiService, AssetTransformOptions, DirectusResponse } from './api.service';

export interface DirectusMeta {
  total_count?: number;
  filter_count?: number;
  page_count?: number;
  page?: number;
}

export interface DirectusListResponse<T> extends DirectusResponse<T> {
  meta?: DirectusMeta;
}

export interface DirectusQueryOptions {
  fields?: string[];
  filter?: Record<string, unknown>;
  deep?: Record<string, unknown>;
  sort?: string | string[];
  search?: string;
  limit?: number;
  page?: number;
  meta?: string[];
}

export interface UploadOptions {
  title?: string;
  description?: string;
  folder?: string;
}

export interface FileItem {
  id: string;
  filename_download: string;
  title?: string;
  description?: string;
  type?: string;
  filesize?: number;
}

@Injectable({ providedIn: 'root' })
export class DirectusService {
  constructor(private api: ApiService) {}

  getMemes(options?: DirectusQueryOptions): Observable<Meme[]> {
    return this.getItems<Meme>('memes', options, false);
  }

  getTags(options?: DirectusQueryOptions): Observable<Tag[]> {
    return this.getItems<Tag>('tags', options, false);
  }

  getItems<T>(collection: string, options?: DirectusQueryOptions, requiresAuth = false): Observable<T[]> {
    return this.api.requestApi<T[]>(this.collectionPath(collection), {
      method: 'GET',
      params: this.buildQueryParams(options),
      requiresAuth,
      handleDirectusData: true
    });
  }

  getItemsWithMeta<T>(collection: string, options?: DirectusQueryOptions, requiresAuth = false): Observable<DirectusListResponse<T[]>> {
    return this.api.requestApi<DirectusListResponse<T[]>>(this.collectionPath(collection), {
      method: 'GET',
      params: this.buildQueryParams(options),
      requiresAuth
    });
  }

  getItem<T>(collection: string, id: string, options?: DirectusQueryOptions, requiresAuth = false): Observable<T> {
    return this.api.requestApi<T>(`${this.collectionPath(collection)}/${id}`, {
      method: 'GET',
      params: this.buildQueryParams(options),
      requiresAuth,
      handleDirectusData: true
    });
  }

  createItem<T>(collection: string, payload: Partial<T> | Record<string, unknown>, requiresAuth = true): Observable<T> {
    return this.api.requestApi<T>(this.collectionPath(collection), {
      method: 'POST',
      body: payload,
      requiresAuth,
      handleDirectusData: true
    });
  }

  updateItem<T>(collection: string, id: string, payload: Partial<T> | Record<string, unknown>, requiresAuth = true): Observable<T> {
    return this.api.requestApi<T>(`${this.collectionPath(collection)}/${id}`, {
      method: 'PATCH',
      body: payload,
      requiresAuth,
      handleDirectusData: true
    });
  }

  deleteItem(collection: string, id: string, requiresAuth = true): Observable<void> {
    return this.api
      .requestApi<DirectusResponse<null>>(`${this.collectionPath(collection)}/${id}`, {
        method: 'DELETE',
        requiresAuth
      })
      .pipe(map(() => void 0));
  }

  uploadAsset(file: File, extra?: UploadOptions): Observable<FileItem> {
    return this.api.uploadFile<FileItem>('files', file, extra, {
      baseUrl: environment.directusUrl,
      requiresAuth: true,
      handleDirectusData: true
    });
  }

  getAssetUrl(assetId: string, options?: AssetTransformOptions): string {
    return this.api.getAssetUrl(assetId, options);
  }

  private collectionPath(collection: string): string {
    return collection.replace(/^\/+/g, '');
  }

  private buildQueryParams(options?: DirectusQueryOptions) {
    if (!options) {
      return undefined;
    }

    const params: Record<string, string | number | boolean> = {};

    if (options.fields?.length) {
      params.fields = options.fields.join(',');
    }

    if (options.sort) {
      params.sort = Array.isArray(options.sort) ? options.sort.join(',') : options.sort;
    }

    if (options.limit !== undefined) {
      params.limit = options.limit;
    }

    if (options.page !== undefined) {
      params.page = options.page;
    }

    if (options.search) {
      params.search = options.search;
    }

    if (options.meta?.length) {
      params.meta = options.meta.join(',');
    }

    if (options.filter) {
      params.filter = JSON.stringify(options.filter);
    }

    if (options.deep) {
      params.deep = JSON.stringify(options.deep);
    }

    return params;
  }
}
