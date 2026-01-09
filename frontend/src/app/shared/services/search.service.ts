import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Meme } from '../interfaces/meme';

export interface SearchResult {
  hits: Meme[];
  totalHits: number;
  processingTimeMs: number;
  query: string;
}

export interface TrendingTag {
  name: string;
  count: number;
}

@Injectable({
  providedIn: 'root'
})
export class SearchService {
  private http = inject(HttpClient);
  
  private searchResultsSubject = new BehaviorSubject<SearchResult | null>(null);
  public searchResults$ = this.searchResultsSubject.asObservable();
  
  private isSearchingSubject = new BehaviorSubject<boolean>(false);
  public isSearching$ = this.isSearchingSubject.asObservable();

  private readonly searchUrl = `${environment.directusUrl}/search`;

  /**
   * Recherche de memes via Meilisearch
   */
  search(query: string, options: {
    limit?: number;
    offset?: number;
    tags?: string[];
    sort?: string;
  } = {}): Observable<SearchResult> {
    this.isSearchingSubject.next(true);
    
    const params: any = {
      q: query,
      limit: options.limit || 20,
      offset: options.offset || 0
    };
    
    if (options.tags && options.tags.length > 0) {
      params.tags = options.tags;
    }
    
    if (options.sort) {
      params.sort = options.sort;
    }

    return this.http.get<SearchResult>(`${this.searchUrl}/memes`, { params }).pipe(
      tap(result => {
        this.searchResultsSubject.next(result);
        this.isSearchingSubject.next(false);
      }),
      catchError(error => {
        console.error('Erreur recherche Meilisearch:', error);
        this.isSearchingSubject.next(false);
        // Fallback: retourner un résultat vide
        return of({
          hits: [],
          totalHits: 0,
          processingTimeMs: 0,
          query
        });
      })
    );
  }

  /**
   * Suggestions de recherche (autocomplete)
   */
  getSuggestions(query: string): Observable<string[]> {
    if (!query || query.length < 2) {
      return of([]);
    }
    
    return this.search(query, { limit: 5 }).pipe(
      map(result => {
        const suggestions = new Set<string>();
        result.hits.forEach(hit => {
          if (hit.title.toLowerCase().includes(query.toLowerCase())) {
            suggestions.add(hit.title);
          }
        });
        return Array.from(suggestions).slice(0, 5);
      })
    );
  }

  /**
   * Récupérer les tags tendance
   */
  getTrendingTags(): Observable<TrendingTag[]> {
    return this.http.get<{data: any[]}>(`${environment.directusApiUrl}/memes_tags`, {
      params: {
        'groupBy[]': 'tags_id',
        'aggregate[count]': '*',
        'sort': '-count',
        'limit': '10'
      }
    }).pipe(
      map(response => {
        return response.data.map(item => ({
          name: item.tags_id?.name || 'Unknown',
          count: item.count
        }));
      }),
      catchError(() => of([]))
    );
  }

  /**
   * Réinitialiser les résultats de recherche
   */
  clearSearch(): void {
    this.searchResultsSubject.next(null);
  }
}
