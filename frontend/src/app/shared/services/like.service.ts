import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class LikeService {
  private apiService = inject(ApiService);
  private authService = inject(AuthService);

  toggleLike(memeId: string): Observable<boolean> {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Utilisateur non connecté');
    }

    return new Observable(observer => {
      // Vérifier si déjà liké
      this.isLiked(memeId).subscribe({
        next: (isLiked) => {
          if (isLiked) {
            // Supprimer le like
            this.removeLike(memeId).subscribe({
              next: () => observer.next(false),
              error: (error) => observer.error(error)
            });
          } else {
            // Ajouter le like
            this.addLike(memeId).subscribe({
              next: () => observer.next(true),
              error: (error) => observer.error(error)
            });
          }
        },
        error: (error) => observer.error(error)
      });
    });
  }

  private addLike(memeId: string): Observable<any> {
    const userId = this.authService.getCurrentUser()?.id;
    if (!userId) {
      return throwError(() => new Error('Utilisateur non connecté'));
    }
    
    return this.apiService.post('memes_likes', {
      meme_id: memeId,
      user_id: userId
    });
  }

  private removeLike(memeId: string): Observable<any> {
    const userId = this.authService.getCurrentUser()?.id;
    if (!userId) {
      return throwError(() => new Error('Utilisateur non connecté'));
    }

    const params: any = {
      'filter[meme_id][_eq]': memeId,
      'filter[user_id][_eq]': userId
    };

    return new Observable(observer => {
      this.apiService.get<{data: any[]}>('memes_likes', params).subscribe({
        next: (response) => {
          if (response.data && response.data.length > 0) {
            const likeId = response.data[0].id;
            this.apiService.delete(`memes_likes/${likeId}`).subscribe({
              next: () => observer.next(true),
              error: (error) => observer.error(error)
            });
          } else {
            observer.next(false);
          }
        },
        error: (error) => observer.error(error)
      });
    });
  }

  isLiked(memeId: string): Observable<boolean> {
    const userId = this.authService.getCurrentUser()?.id;
    if (!userId) return new Observable(observer => observer.next(false));

    const params: any = {
      'filter[meme_id][_eq]': memeId,
      'filter[user_id][_eq]': userId
    };

    return this.apiService.get<{data: any[]}>('memes_likes', params)
      .pipe(map((response) => response.data && response.data.length > 0));
  }
}
