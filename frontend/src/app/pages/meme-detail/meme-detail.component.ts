import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MemeService } from '../../shared/services/meme.service';
import { LikeService } from '../../shared/services/like.service';
import { AuthService } from '../../shared/services/auth.service';
import { ApiService } from '../../shared/services/api.service';
import { Meme } from '../../shared/interfaces/meme';
import { Tag } from '../../shared/interfaces/tag';
import { User } from '../../shared/interfaces/user';

@Component({
  selector: 'app-meme-detail',
  templateUrl: './meme-detail.component.html',
  styleUrls: ['./meme-detail.component.scss']
})
export class MemeDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private memeService = inject(MemeService);
  private likeService = inject(LikeService);
  private authService = inject(AuthService);
  private apiService = inject(ApiService);

  private subscriptions = new Subscription();
  private currentMemeId: string | null = null;

  meme: Meme | null = null;
  isLoading = true;
  error = '';
  currentUser: User | null = null;
  isLiked = false;

  ngOnInit(): void {
    // S'abonner aux changements d'utilisateur
    this.subscriptions.add(
      this.authService.currentUser$.subscribe(user => {
        this.currentUser = user;
        // Si l'utilisateur vient de se connecter et qu'on a un meme chargé, vérifier le like
        if (user && this.currentMemeId) {
          this.checkIfLiked(this.currentMemeId);
        }
      })
    );

    this.subscriptions.add(
      this.route.params.subscribe(params => {
        const memeId = params['id'];
        if (memeId) {
          this.currentMemeId = memeId;
          this.loadMeme(memeId);
          this.incrementViews(memeId);
          if (this.currentUser) {
            this.checkIfLiked(memeId);
          }
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private loadMeme(id: string): void {
    this.isLoading = true;
    this.error = '';

    this.memeService.getMeme(id).subscribe({
      next: (meme) => {
        this.meme = meme;
        // Charger le nombre de likes pour ce meme
        this.loadLikeCount(id);
        this.isLoading = false;
      },
      error: (error) => {
        this.error = 'Meme introuvable';
        this.isLoading = false;
        console.error('Erreur:', error);
      }
    });
  }

  private loadLikeCount(memeId: string): void {
    this.memeService.getLikeCount(memeId).subscribe({
      next: (count) => {
        if (this.meme) {
          this.meme.likes = count;
        }
      },
      error: (error) => {
        console.error('Erreur lors du chargement du nombre de likes:', error);
        // Continuer même si le chargement échoue
      }
    });
  }

  private incrementViews(memeId: string): void {
    // Note: L'incrémentation des vues devrait être gérée côté serveur (Directus Flow)
    // pour éviter les problèmes de permissions et de manipulation.
    // Pour l'instant, on affiche juste les vues existantes.
    // this.memeService.incrementViews(memeId).subscribe({...});
  }

  private checkIfLiked(memeId: string): void {
    this.likeService.isLiked(memeId).subscribe({
      next: (liked) => this.isLiked = liked,
      error: (error) => console.error('Erreur check like:', error)
    });
  }

  getImageUrl(fileId: string): string {
    return this.apiService.getAssetUrl(fileId, 'fit=contain&width=800&quality=90');
  }

  getAuthorId(): string {
    if (!this.meme) return '';
    const user = this.meme.user_created;
    if (typeof user === 'string') return user;
    return user.id;
  }

  getUserName(): string {
    if (!this.meme) return '';
    const user = this.meme.user_created;
    if (typeof user === 'object' && user) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Utilisateur anonyme';
    }
    return 'Utilisateur anonyme';
  }

  getUserAvatar(): string | null {
    if (!this.meme) return null;
    const user = this.meme.user_created;
    if (typeof user === 'object' && user && user.avatar) {
      return this.apiService.getAssetUrl(user.avatar, 'fit=cover&width=40&height=40');
    }
    return null;
  }

  onLike(): void {
    if (!this.currentUser) {
      alert("Veuillez vous connecter pour aimer ce mème.");
      this.router.navigate(['/login']);
      return;
    }
    if (!this.meme) return;

    this.likeService.toggleLike(this.meme.id).subscribe({
      next: (liked) => {
        this.isLiked = liked;
        if (this.meme) {
          this.meme.likes = liked ? this.meme.likes + 1 : this.meme.likes - 1;
        }
      },
      error: (error) => {
        console.error('Erreur lors du like:', error);
      }
    });
  }

  canEditMeme(): boolean {
    if (!this.meme || !this.currentUser) return false;
    return typeof this.meme.user_created === 'string'
      ? this.meme.user_created === this.currentUser.id
      : this.meme.user_created.id === this.currentUser.id;
  }

  onEdit(): void {
    if (this.meme) {
      this.router.navigate(['/edit-meme', this.meme.id]);
    }
  }

  onDelete(): void {
    if (!this.meme) return;

    if (confirm('Êtes-vous sûr de vouloir supprimer ce meme ?')) {
      this.memeService.deleteMeme(this.meme.id).subscribe({
        next: () => {
          this.router.navigate(['/gallery']);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          alert('Erreur lors de la suppression du meme');
        }
      });
    }
  }

  getRelativeTime(date: string): string {
    const now = new Date();
    const memeDate = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - memeDate.getTime()) / 1000);

    if (diffInSeconds < 60) return 'À l\'instant';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minute(s)`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} heure(s)`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} jour(s)`;

    return memeDate.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  shareMeme(): void {
    if (this.meme) {
      if (typeof navigator.share !== 'undefined') {
        navigator.share({
          title: this.meme.title,
          text: `Regarde ce meme ! ${this.meme.title}`,
          url: window.location.href
        }).catch((error) => console.log('Error sharing', error));
      } else {
        // Fallback or just clipboard copy
        navigator.clipboard.writeText(window.location.href).then(() => {
          alert('Lien copié dans le presse-papier !');
        });
      }
    }
  }

  onTagClick(tag: any): void {
      this.router.navigate(['/gallery'], { queryParams: { tag: tag.id } });
  }

  goBack(): void {
    this.router.navigate(['/gallery']);
  }

  goToUserProfile(): void {
    if (this.meme && this.meme.user_created) {
      const userId = typeof this.meme.user_created === 'string' 
        ? this.meme.user_created 
        : this.meme.user_created.id;
      
      this.router.navigate(['/user', userId]);
    }
  }

  shareUrl(): void {
    if (navigator.share) {
      navigator.share({
        title: this.meme?.title,
        url: window.location.href
      }).catch(console.error);
    } else {
      // Fallback
      navigator.clipboard.writeText(window.location.href).then(() => {
        alert('Lien copié dans le presse-papier !');
      });
    }
  }

  castToTag(val: any): Tag {
    // Gère les différents formats de tags
    if (val?.tags_id && typeof val.tags_id === 'object') {
      return val.tags_id as Tag;
    }
    if (typeof val === 'object' && val?.id && val?.name) {
      return val as Tag;
    }
    if (typeof val === 'string') {
      return { id: val, name: 'Unknown', date_created: '' };
    }
    return { id: '', name: 'Unknown', date_created: '' };
  }

  getTagFromItem(item: any): Tag | null {
    if (item?.tags_id && typeof item.tags_id === 'object') {
      return item.tags_id as Tag;
    }
    if (typeof item === 'object' && item?.id && item?.name) {
      return item as Tag;
    }
    return null;
  }
}
