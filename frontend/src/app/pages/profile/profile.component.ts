import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../shared/services/auth.service';
import { MemeService } from '../../shared/services/meme.service';
import { User } from '../../shared/interfaces/user';
import { Meme } from '../../shared/interfaces/meme';
import { Router } from '@angular/router';
import { MemeCardComponent } from '../../shared/components/meme-card/meme-card.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { forkJoin } from 'rxjs';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  private authService = inject(AuthService);
  private memeService = inject(MemeService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  currentUser: User | null = null;
  userMemes: Meme[] = [];
  isLoading = true;
  isEditing = false;
  isSaving = false;
  
  profileForm: FormGroup;

  constructor() {
    this.profileForm = this.fb.group({
      first_name: ['', [Validators.required]],
      last_name: ['', [Validators.required]],
      email: [{value: '', disabled: true}] // Email is usually not editable directly or requires re-verification
    });
  }

  ngOnInit(): void {
    // S'abonner aux changements de l'utilisateur
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      
      if (this.currentUser) {
        this.initForm();
        this.loadUserMemes(this.currentUser.id);
      } else {
        // Si pas d'utilisateur (ex: déconnexion ou rechargement sans auth), on arrête le chargement
        this.isLoading = false;
        // Optionnel : Rediriger si nécessaire, mais l'AuthGuard devrait gérer ça
      }
    });
  }

  private initForm(): void {
    if (this.currentUser) {
      this.profileForm.patchValue({
        first_name: this.currentUser.first_name,
        last_name: this.currentUser.last_name,
        email: this.currentUser.email
      });
    }
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      this.initForm(); // Reset form if cancelling
    }
  }

  async saveProfile(): Promise<void> {
    if (this.profileForm.invalid) return;

    this.isSaving = true;
    try {
      const updatedData = {
        first_name: this.profileForm.get('first_name')?.value,
        last_name: this.profileForm.get('last_name')?.value
      };

      const updatedUser = await this.authService.updateUser(updatedData);
      this.currentUser = updatedUser;
      this.isEditing = false;
    } catch (error) {
      console.error('Erreur mise à jour profil:', error);
      alert('Impossible de mettre à jour le profil.');
    } finally {
      this.isSaving = false;
    }
  }

  private loadUserMemes(userId: string): void {
    this.isLoading = true;
    this.memeService.getUserMemes(userId).subscribe({
      next: (memes) => {
        console.log('✅ Memes chargés:', memes.length);
        this.userMemes = memes;
        // Charger les compteurs de likes
        this.loadLikeCounts();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('❌ Erreur chargement memes utilisateur:', error);
        this.isLoading = false;
      }
    });
  }

  private loadLikeCounts(): void {
    // Pour chaque meme, charger le nombre de likes
    const likeCountRequests = this.userMemes.map(meme =>
      this.memeService.getLikeCount(meme.id).pipe(
        finalize(() => {}) // Continuer même si une demande échoue
      )
    );

    if (likeCountRequests.length === 0) return;

    forkJoin(likeCountRequests).subscribe({
      next: (results) => {
        results.forEach((count, index) => {
          if (this.userMemes[index]) {
            this.userMemes[index].likes = count;
          }
        });
      },
      error: (err) => {
        console.error('Erreur lors du chargement des compteurs de likes:', err);
        // Les compteurs ne se chargeront pas, mais les memes s'affichent quand même
      }
    });
  }

  onMemeClicked(meme: Meme): void {
    this.router.navigate(['/meme', meme.id]);
  }
}

