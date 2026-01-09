import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { Comment, CreateCommentData } from '../interfaces/comment';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class CommentService {
  private apiService = inject(ApiService);
  private authService = inject(AuthService);

  getMemeComments(memeId: string): Observable<Comment[]> {
    const params: any = {
      'filter[meme_id][_eq]': memeId,
      'sort': '-date_created',
      'fields': ['*', 'user_created.first_name', 'user_created.last_name', 'user_created.avatar', 'user_created.id'].join(',')
    };

    return this.apiService.get<{ data: Comment[] }>('meme_comments', params)
      .pipe(map(response => response.data));
  }

  createComment(data: CreateCommentData): Observable<Comment> {
    const payload = {
      meme_id: data.meme_id,
      content: data.content,
    };
    return this.apiService.post<{ data: Comment }>('meme_comments', payload)
      .pipe(map(response => response.data));
  }
}
