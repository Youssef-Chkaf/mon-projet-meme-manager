import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { Meme, MemeTag } from '../../interfaces/meme';
import { Tag } from '../../interfaces/tag';
import { environment } from '../../../../environments/environment';
import { Router } from '@angular/router';

@Component({
  selector: 'app-meme-card',
  templateUrl: './meme-card.component.html',
  styleUrls: ['./meme-card.component.css']
})
export class MemeCardComponent {
  @Input() meme!: Meme;
  @Output() memeClicked = new EventEmitter<Meme>();
  private router = inject(Router);

  // Construit l'URL de l'image Directus
  getImageUrl(fileId: string): string {
    if (!fileId) return '';
    return `${environment.directusAssetsUrl}/${fileId}?fit=cover&width=400&height=400&quality=80`;
  }

  getUserName(): string {
    const user = this.meme.user_created;
    if (typeof user === 'object' && user) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Anonyme';
    }
    return 'Anonyme';
  }
  
  onUserClick(event: Event): void {
    event.stopPropagation();
    const user = this.meme.user_created;
    if (typeof user === 'object' && user && user.id) {
        this.router.navigate(['/user', user.id]);
    }
  }

  // Fonction d'aide pour vérifier si le tag est un objet et non un simple ID
  isTagObject(tagId: any): boolean {
    return typeof tagId === 'object' && tagId !== null;
  }

  getTagName(tag: any): string {
    if (tag?.name) return tag.name;
    if (tag?.tags_id?.name) return tag.tags_id.name;
    return '';
  }

  onMemeClick(): void {
    this.memeClicked.emit(this.meme);
  }
}
