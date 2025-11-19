import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Meme } from '../../interfaces/meme';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-meme-card',
  templateUrl: './meme-card.component.html',
  styleUrls: ['./meme-card.component.css']
})
export class MemeCardComponent {
  @Input() meme!: Meme;
  @Output() memeClicked = new EventEmitter<Meme>();

  // Construit l'URL de l'image Directus
  getImageUrl(fileId: string): string {
    if (!fileId) return '';
    // On demande une image optimisée (width 400)
    return `${environment.directusAssetsUrl}/${fileId}?fit=cover&width=400&height=400&quality=80`;
  }

  getUserName(): string {
    const user = this.meme.user_created;
    if (typeof user === 'object' && user) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Anonyme';
    }
    return 'Anonyme';
  }

  onMemeClick(): void {
    this.memeClicked.emit(this.meme);
  }
}
