import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-tag-chip',
  templateUrl: './tag-chip.component.html',
  styleUrl: './tag-chip.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TagChipComponent {
  @Input({ required: true }) label!: string;
  @Input() selected = false;
  @Input() removable = false;
  @Input() disabled = false;

  @Output() toggled = new EventEmitter<boolean>();
  @Output() removed = new EventEmitter<void>();

  handleToggle(): void {
    if (this.disabled) {
      return;
    }
    this.toggled.emit(!this.selected);
  }

  handleRemove(event: MouseEvent): void {
    event.stopPropagation();
    if (this.disabled) {
      return;
    }
    this.removed.emit();
  }
}
