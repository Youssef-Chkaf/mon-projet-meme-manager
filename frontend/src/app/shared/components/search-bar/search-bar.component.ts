import { Component, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ApiService } from '../../services/api.service';
import { Tag } from '../../interfaces/tag';

@Component({
  selector: 'app-search-bar',
  templateUrl: './search-bar.component.html',
  styleUrls: ['./search-bar.component.scss']
})
export class SearchBarComponent implements OnInit {
  @Output() searchChanged = new EventEmitter<string>();
  @Output() tagsChanged = new EventEmitter<string[]>();

  private apiService = inject(ApiService);

  searchControl = new FormControl('');
  availableTags: Tag[] = [];
  selectedTags: Tag[] = [];
  showTagDropdown = false;

  ngOnInit(): void {
    // Debounce pour la recherche
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(value => {
      this.searchChanged.emit(value || '');
    });

    this.loadTags();
  }

  private loadTags(): void {
    this.apiService.get<{data: Tag[]}>('tags', {
      limit: -1,
      sort: 'name'
    }).subscribe({
      next: (response) => {
        this.availableTags = response.data;
      },
      error: (error) => {
        console.error('Erreur chargement tags:', error);
      }
    });
  }

  toggleTagDropdown(): void {
    this.showTagDropdown = !this.showTagDropdown;
  }

  onTagSelect(tag: Tag): void {
    const index = this.selectedTags.findIndex(t => t.id === tag.id);
    if (index === -1) {
      this.selectedTags.push(tag);
      this.emitSelectedTags();
    }
  }

  onTagRemove(tag: Tag): void {
    const index = this.selectedTags.findIndex(t => t.id === tag.id);
    if (index > -1) {
      this.selectedTags.splice(index, 1);
      this.emitSelectedTags();
    }
  }

  isTagSelected(tag: Tag): boolean {
    return this.selectedTags.some(t => t.id === tag.id);
  }

  private emitSelectedTags(): void {
    this.tagsChanged.emit(this.selectedTags.map(t => t.id));
  }

  clearAll(): void {
    this.searchControl.setValue('');
    this.selectedTags = [];
    this.searchChanged.emit('');
    this.tagsChanged.emit([]);
  }
}
