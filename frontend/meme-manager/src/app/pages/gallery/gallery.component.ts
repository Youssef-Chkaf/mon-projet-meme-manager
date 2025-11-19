import { Component, OnInit, inject } from '@angular/core';
import { MemeService } from '../../shared/services/meme.service';
import { Meme } from '../../shared/interfaces/meme';

@Component({
  selector: 'app-gallery',
  templateUrl: './gallery.component.html',
  styleUrl: './gallery.component.css'
})
export class GalleryComponent implements OnInit {
  private memeService = inject(MemeService);
  
  memes: Meme[] = [];
  isLoading = true;
  error = '';

  ngOnInit(): void {
    this.loadMemes();
  }

  async loadMemes() {
    try {
      this.isLoading = true;
      const response = await this.memeService.getMemes();
      this.memes = response.data;
    } catch (e) {
      console.error(e);
      this.error = 'Impossible de charger les memes.';
    } finally {
      this.isLoading = false;
    }
  }

  onMemeClicked(meme: Meme) {
    console.log('Meme cliqué:', meme);
    // Plus tard : navigation vers le détail
    // this.router.navigate(['/meme', meme.id]);
  }
}
