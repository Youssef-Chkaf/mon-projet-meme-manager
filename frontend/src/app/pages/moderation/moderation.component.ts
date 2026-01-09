import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common'; // if standalone
import { MemeService } from '../../shared/services/meme.service';
import { ApiService } from '../../shared/services/api.service';
import { Meme } from '../../shared/interfaces/meme';

@Component({
  selector: 'app-moderation',
  templateUrl: './moderation.component.html',
  styleUrls: ['./moderation.component.scss']
})
export class ModerationComponent implements OnInit {
  private memeService = inject(MemeService);
  public apiService = inject(ApiService);

  pendingMemes: Meme[] = [];
  reportedMemes: Meme[] = []; // Assuming we might have this
  isLoading = true;

  ngOnInit(): void {
    this.loadPendingMemes();
  }

  loadPendingMemes(): void {
    const params = {
      'filter[status][_eq]': 'draft',
      sort: '-date_created',
      fields: '*'
    };
    this.memeService.getMemes(params).subscribe({
      next: (res) => {
        this.pendingMemes = res.data;
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  approveMeme(meme: Meme): void {
    if (!confirm('Publier ce meme ?')) return;
    this.memeService.updateMeme(meme.id, { status: 'published' }).subscribe({
      next: () => {
        this.pendingMemes = this.pendingMemes.filter(m => m.id !== meme.id);
      }
    });
  }

  deleteMeme(meme: Meme): void {
    if (!confirm('Supprimer définitivement ce meme ?')) return;
    this.memeService.deleteMeme(meme.id).subscribe({
      next: () => {
        this.pendingMemes = this.pendingMemes.filter(m => m.id !== meme.id);
      }
    });
  }

  getImageUrl(fileId: string): string {
      return this.apiService.getAssetUrl(fileId, 'width=300&height=200&fit=cover');
  }
}
