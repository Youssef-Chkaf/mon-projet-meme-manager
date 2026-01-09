import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Tag } from '../../interfaces/tag';

@Component({
  selector: 'app-tag-chip',
  template: `
    <span
      [class]="'inline-flex items-center rounded-full font-medium transition-colors ' +
              getSizeClass() + ' ' +
              (clickable ? 'cursor-pointer hover:bg-blue-200 bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-700')"
      (click)="onClick()"
    >
      #{{ tag.name }}

      <button
        *ngIf="removable"
        type="button"
        (click)="onRemove($event)"
        class="ml-1 text-current hover:text-red-600 focus:outline-none"
        title="Supprimer ce tag"
      >
        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </span>
  `,
  styles: []
})
export class TagChipComponent {
  @Input() tag!: Tag;
  @Input() removable = false;
  @Input() clickable = false;
  @Input() size: 'small' | 'medium' = 'medium';
  @Output() tagClick = new EventEmitter<Tag>();
  @Output() tagRemove = new EventEmitter<Tag>();

  onClick(): void {
    if (this.clickable) {
      this.tagClick.emit(this.tag);
    }
  }

  onRemove(event: Event): void {
    event.stopPropagation();
    this.tagRemove.emit(this.tag);
  }

  getSizeClass(): string {
    return this.size === 'small' ? 'text-xs px-2 py-1' : 'text-sm px-3 py-1';
  }
}
