import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Meme } from '../interfaces/meme';

@Injectable({
  providedIn: 'root'
})
export class MemeService {
  private http = inject(HttpClient);

  // Récupérer les memes avec pagination et filtres
  async getMemes(page: number = 1, limit: number = 12): Promise<{data: Meme[], meta: any}> {
    const params = new HttpParams()
      .set('limit', limit)
      .set('offset', (page - 1) * limit)
      .set('sort', '-date_created')
      // On demande à Directus de "peupler" (join) les relations
      .set('fields', ['*', 'user_created.first_name', 'user_created.last_name', 'tags.tags_id.name'].join(','));

    const response: any = await firstValueFrom(
      this.http.get(`${environment.directusApiUrl}/memes`, { params })
    );

    return response;
  }

  // Récupérer un meme spécifique
  async getMeme(id: string): Promise<Meme> {
    const params = new HttpParams()
      .set('fields', ['*', 'user_created.first_name', 'user_created.last_name', 'user_created.avatar', 'tags.tags_id.*'].join(','));

    const response: any = await firstValueFrom(
      this.http.get(`${environment.directusApiUrl}/memes/${id}`, { params })
    );
    return response.data;
  }
}
