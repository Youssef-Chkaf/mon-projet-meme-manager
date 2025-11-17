import { Injectable } from '@angular/core';
import { Observable, map, switchMap, take, throwError } from 'rxjs';

import { MemeLike } from '../interfaces/meme';
import { AuthService } from './auth.service';
import { DirectusService } from './directus.service';

export interface ToggleLikeResult {
  liked: boolean;
  totalLikes: number;
}

@Injectable({ providedIn: 'root' })
export class LikeService {
  private readonly collection = 'memes_likes';

  constructor(private directus: DirectusService, private auth: AuthService) {}

  getLikeCount(memeId: string): Observable<number> {
    return this.directus
      .getItemsWithMeta<MemeLike>(this.collection, {
        filter: { meme_id: { _eq: memeId } },
        limit: -1,
        meta: ['filter_count']
      })
      .pipe(map((response) => response.meta?.filter_count ?? response.data.length));
  }

  toggleLike(memeId: string): Observable<ToggleLikeResult> {
    return this.auth.currentUser$.pipe(
      take(1),
      switchMap((user) => {
        if (!user) {
          return throwError(() => new Error('Vous devez être connecté pour liker ce meme.'));
        }

        return this.findUserLike(memeId, user.id).pipe(
          switchMap((existingLike) => {
            if (existingLike) {
              return this.directus.deleteItem(this.collection, existingLike.id, true).pipe(
                switchMap(() => this.getLikeCount(memeId)),
                map((totalLikes) => ({ liked: false, totalLikes }))
              );
            }

            return this.directus
              .createItem<MemeLike>(
                this.collection,
                {
                  meme_id: memeId,
                  user_id: user.id
                },
                true
              )
              .pipe(
                switchMap(() => this.getLikeCount(memeId)),
                map((totalLikes) => ({ liked: true, totalLikes }))
              );
          })
        );
      })
    );
  }

  private findUserLike(memeId: string, userId: string): Observable<MemeLike | null> {
    return this.directus
      .getItems<MemeLike>(
        this.collection,
        {
          filter: {
            meme_id: { _eq: memeId },
            user_id: { _eq: userId }
          },
          limit: 1
        },
        true
      )
      .pipe(map((likes) => likes[0] ?? null));
  }
}
