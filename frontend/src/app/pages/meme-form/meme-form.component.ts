import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MemeService } from '../../shared/services/meme.service';
import { ApiService } from '../../shared/services/api.service';
import { Tag } from '../../shared/interfaces/tag';

@Component({
  selector: 'app-meme-form',
  templateUrl: './meme-form.component.html',
  styleUrls: ['./meme-form.component.css']
})
export class MemeFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private memeService = inject(MemeService);
  private apiService = inject(ApiService);

  form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    image: [null as File | null, [Validators.required]]
  });

  isLoading = false;
  errorMessage = '';
  availableTags: Tag[] = [];
  selectedTags: Tag[] = [];

  ngOnInit(): void {
    this.loadTags();
  }

  private loadTags(): void {
    this.apiService.get<{data: Tag[]}>('tags', { limit: -1, sort: 'name' })
      .subscribe({
        next: (response) => {
          this.availableTags = response.data;
        },
        error: (error) => {
          console.error('Erreur chargement tags:', error);
        }
      });
  }

  onFileSelected(file: File): void {
    this.form.patchValue({ image: file });
    this.form.get('image')?.updateValueAndValidity();
  }

  onFileError(error: string): void {
    this.errorMessage = error;
  }

  onTagToggle(tag: Tag): void {
    const index = this.selectedTags.findIndex(t => t.id === tag.id);
    if (index > -1) {
      this.selectedTags.splice(index, 1);
    } else {
      this.selectedTags.push(tag);
    }
  }

  isTagSelected(tag: Tag): boolean {
    return this.selectedTags.some(t => t.id === tag.id);
  }

  async submit() {
    if (this.form.invalid || !this.form.value.title || !this.form.value.image) {
      this.errorMessage = "Veuillez remplir tous les champs correctement.";
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      await this.memeService.createMeme({
        title: this.form.value.title,
        image: this.form.value.image,
        tags: this.selectedTags.map(t => t.id)
      });
      this.router.navigate(['/gallery']);
    } catch (error) {
      console.error(error);
      this.errorMessage = "Une erreur est survenue lors de la création du meme.";
    } finally {
      this.isLoading = false;
    }
  }
}
