import { Injectable } from '@angular/core';
import { Observable, map, of, switchMap, throwError } from 'rxjs';

import { CreateMemeData, Meme } from '../interfaces/meme';
import { AuthService } from './auth.service';
import { DirectusListResponse, DirectusQueryOptions, DirectusService } from './directus.service';

export interface GalleryFilters {
  search?: string;
  tagId?: string;
  authorId?: string;
  status?: 'published' | 'draft' | 'archived';
}

@Injectable({ providedIn: 'root' })
export class MemeService {
  private readonly collection = 'memes';

  constructor(private directus: DirectusService, private auth: AuthService) {}

  getGallery(page = 1, limit = 12, filters: GalleryFilters = {}): Observable<DirectusListResponse<Meme[]>> {
    const query = this.buildGalleryQuery(page, limit, filters);
    return this.directus.getItemsWithMeta<Meme>(this.collection, query);
  }

  getById(id: string): Observable<Meme> {
    return this.directus.getItem<Meme>(this.collection, id, {
      fields: this.defaultFields(),
      deep: { tags: { _filter: {} } }
    });
  }

  getCurrentUserMemes(): Observable<Meme[]> {
    const user = this.auth.getCurrentUser();
    if (!user) {
      return throwError(() => new Error('Utilisateur non authentifié'));
    }

    return this.directus.getItems<Meme>(this.collection, {
      fields: this.defaultFields(),
      filter: {
        user_created: { _eq: user.id }
      },
      sort: ['-date_created']
    }, true);
  }

  createMeme(payload: CreateMemeData): Observable<Meme> {
    return this.directus.uploadAsset(payload.image, {
      title: payload.title
    }).pipe(
      switchMap((file) => {
        const body: Record<string, unknown> = {
          title: payload.title,
          image: file.id,
          status: payload.status ?? 'published'
        };

        if (payload.tags?.length) {
          body.tags = payload.tags.map((tagId) => ({ tags_id: tagId }));
        }

        return this.directus.createItem<Meme>(this.collection, body, true);
      })
    );
  }

  updateMeme(id: string, payload: Partial<CreateMemeData>): Observable<Meme> {
    const upload$ = payload.image ? this.directus.uploadAsset(payload.image, { title: payload.title }) : of(null);

    return upload$.pipe(
      switchMap((file) => {
        const body: Record<string, unknown> = {};

        if (payload.title !== undefined) {
          body.title = payload.title;
        }

        if (payload.status) {
          body.status = payload.status;
        }

        if (payload.tags !== undefined) {
          body.tags = payload.tags.map((tagId) => ({ tags_id: tagId }));
        }

        if (file) {
          body.image = file.id;
        }

        if (!Object.keys(body).length) {
          return this.getById(id);
        }

        return this.directus.updateItem<Meme>(this.collection, id, body, true);
      })
    );
  }

  deleteMeme(id: string): Observable<void> {
    return this.directus.deleteItem(this.collection, id, true);
  }

  incrementViews(id: string): Observable<void> {
    return this.directus
      .updateItem<Meme>(this.collection, id, { views: { _inc: 1 } })
      .pipe(map(() => void 0));
  }

  private buildGalleryQuery(page: number, limit: number, filters: GalleryFilters): DirectusQueryOptions {
    const filter: Record<string, unknown> = {
      status: { _eq: filters.status ?? 'published' }
    };

    if (filters.authorId) {
      filter.user_created = { _eq: filters.authorId };
    }

    if (filters.tagId) {
      filter.tags = {
        tags_id: {
          id: { _eq: filters.tagId }
        }
      };
    }

    if (filters.search) {
      filter['_or'] = [
        { title: { _contains: filters.search } },
        { tags: { tags_id: { name: { _contains: filters.search } } } }
      ];
    }

    return {
      fields: this.defaultFields(),
      filter,
      limit,
      page,
      sort: ['-date_created'],
      meta: ['filter_count', 'total_count']
    };
  }

  private defaultFields(): string[] {
    return ['*', 'tags.tags_id.*', 'user_created.*'];
  }
}
