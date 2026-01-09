import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil, switchMap } from 'rxjs/operators';
import { SearchService, SearchResult, TrendingTag } from '../../shared/services/search.service';
import { MemeService } from '../../shared/services/meme.service';
import { ApiService } from '../../shared/services/api.service';
import { Meme } from '../../shared/interfaces/meme';
import { Tag } from '../../shared/interfaces/tag';

@Component({
  selector: 'app-explore',
  templateUrl: './explore.component.html',
  styleUrls: ['./explore.component.scss']
})
export class ExploreComponent implements OnInit, OnDestroy {
  private searchService = inject(SearchService);
  private memeService = inject(MemeService);
  private apiService = inject(ApiService);
  private router = inject(Router);
  private destroy$ = new Subject<void>();

  searchControl = new FormControl('');
  searchResults: Meme[] = [];
  suggestions: string[] = [];
  isSearching = false;
  showSuggestions = false;

  // Catégories et tags
  allTags: Tag[] = [];
  trendingTags: TrendingTag[] = [];
  selectedTag: Tag | null = null;

  // Memes par catégorie
  trendingMemes: Meme[] = [];
  recentMemes: Meme[] = [];
  categoryMemes: Meme[] = [];

  // UI State
  activeTab: 'trending' | 'recent' | 'category' = 'trending';
  isLoading = true;

  ngOnInit(): void {
    this.loadInitialData();
    this.setupSearch();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadInitialData(): void {
    this.isLoading = true;

    // Charger les tags
    this.apiService.get<{data: Tag[]}>('tags', { limit: -1, sort: 'name' })
      .subscribe(response => {
        this.allTags = response.data;
      });

    // Charger les memes tendance (les plus likés)
    this.memeService.getMemes({
      limit: 12,
      sort: '-likes_count,-date_created',
      fields: '*,user_created.first_name,user_created.last_name,tags.tags_id.name'
    }).subscribe({
      next: (response) => {
        this.trendingMemes = response.data;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });

    // Charger les memes récents
    this.memeService.getMemes({
      limit: 12,
      sort: '-date_created',
      fields: '*,user_created.first_name,user_created.last_name,tags.tags_id.name'
    }).subscribe({
      next: (response) => {
        this.recentMemes = response.data;
      }
    });
  }

  private setupSearch(): void {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(query => {
      if (query && query.length >= 2) {
        this.performSearch(query);
      } else {
        this.searchResults = [];
        this.showSuggestions = false;
      }
    });
  }

  private performSearch(query: string): void {
    this.isSearching = true;
    this.searchService.search(query, { limit: 20 }).subscribe({
      next: (result) => {
        this.searchResults = result.hits;
        this.isSearching = false;
      },
      error: () => {
        this.isSearching = false;
      }
    });
  }

  onSearchFocus(): void {
    if (this.searchControl.value && this.searchControl.value.length >= 2) {
      this.showSuggestions = true;
    }
  }

  onSearchBlur(): void {
    // Délai pour permettre le clic sur une suggestion
    setTimeout(() => this.showSuggestions = false, 200);
  }

  selectSuggestion(suggestion: string): void {
    this.searchControl.setValue(suggestion);
    this.showSuggestions = false;
  }

  clearSearch(): void {
    this.searchControl.setValue('');
    this.searchResults = [];
  }

  // Navigation par tags
  selectTag(tag: Tag): void {
    this.selectedTag = tag;
    this.activeTab = 'category';
    this.loadMemesByTag(tag.id);
  }

  clearTagFilter(): void {
    this.selectedTag = null;
    this.activeTab = 'trending';
  }

  private loadMemesByTag(tagId: string): void {
    this.isLoading = true;
    this.memeService.getMemes({
      limit: 20,
      sort: '-date_created',
      fields: '*,user_created.first_name,user_created.last_name,tags.tags_id.name',
      'filter[tags][tags_id][id][_eq]': tagId
    }).subscribe({
      next: (response) => {
        this.categoryMemes = response.data;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  setActiveTab(tab: 'trending' | 'recent' | 'category'): void {
    this.activeTab = tab;
    if (tab !== 'category') {
      this.selectedTag = null;
    }
  }

  onMemeClick(meme: Meme): void {
    this.router.navigate(['/meme', meme.id]);
  }

  getImageUrl(fileId: string): string {
    return this.apiService.getAssetUrl(fileId, 'fit=cover&width=400&height=400&quality=80');
  }

  get displayedMemes(): Meme[] {
    if (this.searchResults.length > 0) {
      return this.searchResults;
    }
    switch (this.activeTab) {
      case 'trending': return this.trendingMemes;
      case 'recent': return this.recentMemes;
      case 'category': return this.categoryMemes;
      default: return this.trendingMemes;
    }
  }
}
