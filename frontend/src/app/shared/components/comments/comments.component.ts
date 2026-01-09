import { Component, Input, OnInit, OnDestroy, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { CommentService } from '../../services/comment.service';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { Comment } from '../../interfaces/comment';
import { User } from '../../interfaces/user';

@Component({
  selector: 'app-comments',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './comments.component.html',
  styleUrls: ['./comments.component.css']
})
export class CommentsComponent implements OnInit, OnDestroy {
  @Input() memeId!: string;
  
  private commentService = inject(CommentService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  public apiService = inject(ApiService);
  private subscription = new Subscription();

  comments: Comment[] = [];
  currentUser: User | null = null;
  commentForm: FormGroup;
  isLoading = false;

  constructor() {
    this.commentForm = this.fb.group({
      content: ['', [Validators.required, Validators.minLength(2)]]
    });
  }

  ngOnInit(): void {
    this.subscription.add(
      this.authService.currentUser$.subscribe(user => {
        this.currentUser = user;
      })
    );
    
    if (this.memeId) {
      this.loadComments();
    }
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  loadComments(): void {
    this.isLoading = true;
    this.commentService.getMemeComments(this.memeId).subscribe({
      next: (data) => {
        this.comments = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur chargement commentaires', err);
        this.isLoading = false;
      }
    });
  }

  onSubmit(): void {
    this.submitComment();
  }

  submitComment(): void {
    if (this.commentForm.invalid || !this.currentUser) return;

    const content = this.commentForm.get('content')?.value;
    
    this.commentService.createComment({
      meme_id: this.memeId,
      content: content
    }).subscribe({
      next: (newComment: Comment) => {
        const commentDisplay: Comment = {
          ...newComment,
          user_created: this.currentUser!
        };
        this.comments.unshift(commentDisplay);
        this.commentForm.reset();
      },
      error: (err: any) => console.error('Erreur ajout commentaire', err)
    });
  }

  getUserName(user: any): string {
    if (typeof user === 'object' && user) {
        return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Utilisateur';
    }
    return 'Utilisateur';
  }
  
  // Correction: interpolation string fixed above (removed $ inside quotes for PS compatibility, will fix manually inside TS)
  
  getUserAvatar(user: any): string | null {
    if (typeof user === 'object' && user && user.avatar) {
        return this.apiService.getAssetUrl(user.avatar, 'fit=cover&width=40&height=40');
    }
    return null;
  }
}
