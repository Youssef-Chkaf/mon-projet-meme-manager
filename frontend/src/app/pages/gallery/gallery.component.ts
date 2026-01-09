import { Component, OnInit, inject, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { Meme } from '../../shared/interfaces/meme';
import { MemeService } from '../../shared/services/meme.service';
import { AuthService } from '../../shared/services/auth.service';
import { ApiService } from '../../shared/services/api.service';
import { Observable, forkJoin, of } from 'rxjs';
import { map, finalize, catchError } from 'rxjs/operators';

interface Tag {
  id: string;
  name: string;
  preview_image?: string;
}

@Component({
  selector: 'app-gallery',
  templateUrl: './gallery.component.html',
  styleUrls: ['./gallery.component.css']
})
export class GalleryComponent implements OnInit {
  private memeService = inject(MemeService);
  private authService = inject(AuthService);
  private apiService = inject(ApiService);
  private router = inject(Router);

  memes: Meme[] = [];
  popularTags: Tag[] = [];
  isLoading = true;
  error: string | null = null;
  
  activeFilter: 'all' | 'trending' | 'recent' = 'all';
  selectedTag: string | null = null;
  searchQuery: string = '';
  private searchTimeout: any;
  
  // Infinite Scroll
  currentPage = 1;
  itemsPerPage = 12;
  hasMore = true;
  isLoadingMore = false;
  
  isAuthenticated$: Observable<boolean>;

  constructor() {
    this.isAuthenticated$ = this.authService.isAuthenticated$;
  }

  ngOnInit(): void {
    this.loadMemes(true);
    this.loadPopularTags();
  }

  @HostListener('window:scroll', [])
  onScroll(): void {
    if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 500) {
      if (!this.isLoading && !this.isLoadingMore && this.hasMore) {
        this.loadMemes(false);
      }
    }
  }

  onSearch(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.loadMemes(true);
    }, 300);
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.loadMemes(true);
  }

  clearTagFilter(): void {
    this.selectedTag = null;
    this.loadMemes(true);
  }

  getSelectedTagName(): string {
    const tag = this.popularTags.find(t => t.id === this.selectedTag);
    return tag?.name || '';
  }

  loadMemes(reset: boolean = false): void {
    if (reset) {
      this.currentPage = 1;
      this.hasMore = true;
      this.isLoading = true;
      this.memes = [];
    } else {
      this.isLoadingMore = true;
      this.currentPage++;
    }
    this.error = null;
    
    let params: any = {
      fields: 'id,title,image,date_created,status,user_created.id,user_created.first_name,user_created.last_name,tags.tags_id.id,tags.tags_id.name',
      sort: '-date_created',
      'filter[status][_eq]': 'published',
      limit: this.itemsPerPage,
      offset: (this.currentPage - 1) * this.itemsPerPage
    };
    
    // Filtre par recherche texte
    if (this.searchQuery && this.searchQuery.trim()) {
      params['filter[title][_icontains]'] = this.searchQuery.trim();
    }
    
    // Filtre par tag
    if (this.selectedTag) {
      params['filter[tags][tags_id][id][_eq]'] = this.selectedTag;
    }
    
    // Tri selon le filtre actif
    if (this.activeFilter === 'trending') {
      params.sort = '-date_created'; // Tri par date, les likes seront triés côté client
    }
    
    this.memeService.getMemes(params).subscribe({
      next: (response) => {
        const newMemes = response.data.map((meme: any) => ({
          ...meme,
          user_name: meme.user_created ? 
            `${meme.user_created.first_name || ''} ${meme.user_created.last_name || ''}`.trim() || 'Utilisateur' : 
            'Utilisateur',
          user_avatar: null,
          tags: meme.tags?.map((t: any) => t.tags_id).filter((t: any) => t) || []
        }));

        if (newMemes.length < this.itemsPerPage) {
          this.hasMore = false;
        }

        if (reset) {
          this.memes = newMemes;
        } else {
          this.memes = [...this.memes, ...newMemes];
        }

        this.loadLikeCountsForMemes(newMemes); // Only load for new memes (optimized)
        this.checkUserLikesForMemes(newMemes);
        
        // Trier par likes si mode tendances (après chargement des likes)
        if (this.activeFilter === 'trending') {
          setTimeout(() => this.sortByLikes(), 500);
        }
        this.isLoading = false;
        this.isLoadingMore = false;
      },
      error: (err) => {
        this.error = 'Impossible de charger les memes.';
        console.error(err);
        this.isLoading = false;
        this.isLoadingMore = false;
      }
    });
  }

  private loadPopularTags(): void {
    this.apiService.get<{data: Tag[]}>('tags', {
      limit: 10,
      sort: '-memes_count'
    }).subscribe({
      next: (response) => {
        this.popularTags = response.data;
      },
      error: () => {
        // Silently fail - tags are not critical
      }
    });
  }

  private loadLikeCountsForMemes(memesToLoad: Meme[]): void {
    const likeCountRequests = memesToLoad.map(meme =>
      this.memeService.getLikeCount(meme.id).pipe(
        map(count => ({ memeId: meme.id, count })),
        catchError(() => of({ memeId: meme.id, count: 0 }))
      )
    );

    if (likeCountRequests.length === 0) return;

    forkJoin(likeCountRequests).subscribe({
      next: (results) => {
        results.forEach(result => {
          const meme = this.memes.find(m => m.id === result.memeId);
          if (meme) {
            meme.likes = result.count;
          }
        });
      }
    });
  }

  private checkUserLikesForMemes(memesToCheck: Meme[]): void {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) return;

    memesToCheck.forEach(meme => {
      this.memeService.hasUserLiked(meme.id, currentUser.id).subscribe({
        next: (hasLiked) => {
          meme.isLiked = hasLiked;
        }
      });
    });
  }

  private loadLikeCounts(): void {
    this.loadLikeCountsForMemes(this.memes);
  }

  private checkUserLikes(): void {
    this.checkUserLikesForMemes(this.memes);
  }

  setFilter(filter: 'all' | 'trending' | 'recent'): void {
    this.activeFilter = filter;
    this.selectedTag = null;
    this.loadMemes(true);
  }

  setTagFilter(tagId: string): void {
    if (this.selectedTag === tagId) {
      this.selectedTag = null;
    } else {
      this.selectedTag = tagId;
    }
    this.activeFilter = 'all';
    this.loadMemes(true);
  }

  toggleLike(meme: Meme): void {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    if (meme.isLiked) {
      this.memeService.unlikeMeme(meme.id, currentUser.id).subscribe({
        next: () => {
          meme.isLiked = false;
          meme.likes = (meme.likes || 1) - 1;
        }
      });
    } else {
      this.memeService.likeMeme(meme.id).subscribe({
        next: () => {
          meme.isLiked = true;
          meme.likes = (meme.likes || 0) + 1;
        }
      });
    }
  }

  getMemeImageUrl(fileId: string): string {
    return this.apiService.getAssetUrl(fileId, 'quality=85');
  }

  getAvatarUrl(avatar: string): string {
    return this.apiService.getAssetUrl(avatar, 'fit=cover&width=50&height=50');
  }

  getTagImageUrl(image: string): string {
    return this.apiService.getAssetUrl(image, 'fit=cover&width=70&height=70');
  }

  getUserInitial(meme: Meme): string {
    if (meme.user_name && meme.user_name !== 'Utilisateur') {
      return meme.user_name.charAt(0).toUpperCase();
    }
    return 'U';
  }

  getRelativeTime(date: string): string {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    const diffWeeks = Math.floor(diffDays / 7);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    if (diffWeeks < 4) return `Il y a ${diffWeeks} sem`;
    return past.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  goToUserProfile(userId: any): void {
    if (userId?.id) {
      this.router.navigate(['/user', userId.id]);
    } else if (typeof userId === 'string') {
      this.router.navigate(['/user', userId]);
    }
  }

  onMemeClicked(meme: Meme): void {
    this.router.navigate(['/meme', meme.id]);
  }

  getTagName(tag: any): string {
    // Gère les deux formats possibles : { name } ou { tags_id: { name } }
    if (tag?.name) return tag.name;
    if (tag?.tags_id?.name) return tag.tags_id.name;
    return '';
  }

  getTagId(tag: any): string {
    // Gère les deux formats possibles : { id } ou { tags_id: { id } }
    if (tag?.id && !tag?.tags_id) return tag.id;
    if (tag?.tags_id?.id) return tag.tags_id.id;
    return tag?.id || '';
  }

  private sortByLikes(): void {
    this.memes.sort((a, b) => (b.likes || 0) - (a.likes || 0));
  }

  logout(): void {
    this.authService.logout();
  }
}
