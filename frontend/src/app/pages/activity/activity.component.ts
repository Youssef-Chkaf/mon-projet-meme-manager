import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../shared/services/api.service';
import { AuthService } from '../../shared/services/auth.service';
import { User } from '../../shared/interfaces/user';

interface ActivityItem {
  id: string;
  type: 'like' | 'comment' | 'follow';
  user: {
    id: string;
    name: string;
    avatar?: string;
  };
  meme?: {
    id: string;
    image: string;
    title: string;
  };
  content?: string;
  date_created: string;
}

@Component({
  selector: 'app-activity',
  templateUrl: './activity.component.html',
  styleUrls: ['./activity.component.scss']
})
export class ActivityComponent implements OnInit {
  private apiService = inject(ApiService);
  private authService = inject(AuthService);
  private router = inject(Router);

  activities: ActivityItem[] = [];
  isLoading = true;
  currentUser: User | null = null;

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }
    this.loadActivities();
  }

  private loadActivities(): void {
    this.isLoading = true;
    
    // Charger les likes récents sur mes memes
    this.apiService.get<{data: any[]}>('memes_likes', {
      'filter[meme_id][user_created][_eq]': '$CURRENT_USER',
      'fields': 'id,date_created,user_id.id,user_id.first_name,user_id.last_name,user_id.avatar,meme_id.id,meme_id.image,meme_id.title',
      'sort': '-date_created',
      'limit': 50
    }).subscribe({
      next: (response) => {
        this.activities = response.data.map(item => ({
          id: item.id,
          type: 'like' as const,
          user: {
            id: item.user_id?.id || '',
            name: `${item.user_id?.first_name || ''} ${item.user_id?.last_name || ''}`.trim() || 'Utilisateur',
            avatar: item.user_id?.avatar
          },
          meme: item.meme_id ? {
            id: item.meme_id.id,
            image: item.meme_id.image,
            title: item.meme_id.title
          } : undefined,
          date_created: item.date_created
        }));
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        // Afficher des activités vides
        this.activities = [];
      }
    });
  }

  getImageUrl(fileId: string): string {
    return this.apiService.getAssetUrl(fileId, 'fit=cover&width=80&height=80&quality=80');
  }

  getAvatarUrl(avatar: string): string {
    return this.apiService.getAssetUrl(avatar, 'fit=cover&width=50&height=50');
  }

  getRelativeTime(date: string): string {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `${diffMins}min`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}j`;
    return past.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  onMemeClick(memeId: string): void {
    this.router.navigate(['/meme', memeId]);
  }

  onUserClick(userId: string): void {
    this.router.navigate(['/user', userId]);
  }
}
