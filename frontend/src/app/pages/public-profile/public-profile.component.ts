import { Component, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { MemeService } from '../../shared/services/meme.service';
import { ApiService } from '../../shared/services/api.service';
import { Meme } from '../../shared/interfaces/meme';
import { User } from '../../shared/interfaces/user';
import { forkJoin } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-public-profile',
  templateUrl: './public-profile.component.html',
  styleUrls: ['./public-profile.component.scss']
})
export class PublicProfileComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);
  private memeService = inject(MemeService);
  private apiService = inject(ApiService);

  user: User | null = null;
  userMemes: Meme[] = [];
  isLoading = true;
  userId: string | null = null;

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.userId = params['id'];
      if (this.userId) {
        this.loadProfile(this.userId);
      }
    });
  }

  private loadProfile(userId: string): void {
    this.isLoading = true;

    // 1. Charger les infos utilisateur (endpoint system /users, pas /items)
    const url = `${environment.directusUrl}/users/${userId}`;
    this.http.get<{data: User}>(url, { 
      params: { fields: ['id', 'first_name', 'last_name', 'avatar', 'date_created'].join(',') } 
    }).subscribe({
      next: (response) => {
        this.user = response.data;
        // 2. Charger les memes de l'utilisateur
        this.loadUserMemes(userId);
      },
      error: (err) => {
        console.error('Erreur chargement profil', err);
        this.isLoading = false;
      }
    });
  }

  private loadUserMemes(userId: string): void {
    this.memeService.getUserMemes(userId).subscribe({
      next: (memes) => {
        this.userMemes = memes;
        this.loadLikeCounts();
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur chargement memes', err);
        this.isLoading = false;
      }
    });
  }

  private loadLikeCounts(): void {
    const likeDownloads = this.userMemes.map(meme => 
      this.memeService.getLikeCount(meme.id).pipe(finalize(() => {}))
    );

    if (likeDownloads.length === 0) return;

    forkJoin(likeDownloads).subscribe(counts => {
      counts.forEach((count, index) => {
        if (this.userMemes[index]) this.userMemes[index].likes = count;
      });
    });
  }
  
  getUserAvatar(): string | null {
    if (this.user && this.user.avatar) {
      return this.apiService.getAssetUrl(this.user.avatar, 'fit=cover&width=150&height=150');
    }
    return null;
  }
}
