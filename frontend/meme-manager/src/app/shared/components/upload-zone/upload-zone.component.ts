import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnDestroy, Output } from '@angular/core';

@Component({
  selector: 'app-upload-zone',
  templateUrl: './upload-zone.component.html',
  styleUrl: './upload-zone.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UploadZoneComponent implements OnDestroy {
  @Input() accept = 'image/*';
  @Input() hint = 'Glissez-déposez votre image ou cliquez pour sélectionner un fichier.';
  @Input() maxSizeMb = 5;

  @Output() fileSelected = new EventEmitter<File>();
  @Output() invalidFile = new EventEmitter<string>();

  isDragOver = false;
  errorMessage: string | null = null;
  previewUrl: string | null = null;
  private selectedFile?: File;

  ngOnDestroy(): void {
    this.revokePreview();
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || !input.files.length) {
      return;
    }
    this.processFile(input.files[0]);
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.processFile(file);
    }
  }

  removeFile(): void {
    this.selectedFile = undefined;
    this.revokePreview();
    this.errorMessage = null;
  }

  private processFile(file: File): void {
    if (!this.isAccepted(file)) {
      const message = `Format non autorisé (${file.type || file.name}).`;
      this.setError(message);
      this.invalidFile.emit(message);
      return;
    }

    if (!this.isWithinSize(file)) {
      const message = `Le fichier dépasse ${this.maxSizeMb} Mo.`;
      this.setError(message);
      this.invalidFile.emit(message);
      return;
    }

    this.errorMessage = null;
    this.selectedFile = file;
    this.generatePreview(file);
    this.fileSelected.emit(file);
  }

  private isAccepted(file: File): boolean {
    if (!this.accept || this.accept === '*') {
      return true;
    }

    const acceptedTypes = this.accept.split(',').map((type) => type.trim());
    return acceptedTypes.some((type) => {
      if (type === file.type) {
        return true;
      }
      if (type.endsWith('/*')) {
        const prefix = type.replace('/*', '');
        return file.type.startsWith(prefix);
      }
      return file.name.toLowerCase().endsWith(type.toLowerCase());
    });
  }

  private isWithinSize(file: File): boolean {
    const maxBytes = this.maxSizeMb * 1024 * 1024;
    return file.size <= maxBytes;
  }

  private generatePreview(file: File): void {
    this.revokePreview();
    this.previewUrl = URL.createObjectURL(file);
  }

  private revokePreview(): void {
    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
      this.previewUrl = null;
    }
  }

  private setError(message: string): void {
    this.selectedFile = undefined;
    this.revokePreview();
    this.errorMessage = message;
  }
}
