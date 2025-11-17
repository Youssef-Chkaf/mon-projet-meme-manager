import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { Meme, MemeTag } from '../../interfaces/meme';
import { DirectusService } from '../../services/directus.service';

@Component({
  selector: 'app-meme-card',
  templateUrl: './meme-card.component.html',
  styleUrl: './meme-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MemeCardComponent {
  @Input({ required: true }) meme!: Meme;
  @Input() liked = false;
  @Input() showActions = true;
  @Input() showAuthor = true;

  @Output() like = new EventEmitter<Meme>();
  @Output() view = new EventEmitter<Meme>();
  @Output() tagSelected = new EventEmitter<string>();

  constructor(private directus: DirectusService) {}

  get coverUrl(): string {
    if (!this.meme?.image) {
      return 'https://placehold.co/600x600?text=Meme';
    }
    return this.directus.getAssetUrl(String(this.meme.image), {
      width: 800,
      height: 800,
      fit: 'cover'
    });
  }

  get authorName(): string {
    const author = this.meme?.user_created;
    if (!author || typeof author === 'string') {
      return 'Anonyme';
    }

    const fullname = [author.first_name, author.last_name].filter(Boolean).join(' ');
    return fullname || author.email || 'Anonyme';
  }

  handleLike(): void {
    this.like.emit(this.meme);
  }

  handleView(): void {
    this.view.emit(this.meme);
  }

  handleTag(tag: MemeTag): void {
    const id = typeof tag.tags_id === 'string' ? tag.tags_id : tag.tags_id?.id;
    if (id) {
      this.tagSelected.emit(id);
    }
  }

  tagLabel(tag: MemeTag): string {
    if (!tag.tags_id) {
      return '';
    }
    return typeof tag.tags_id === 'string' ? tag.tags_id : tag.tags_id.name;
  }
}
