import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

type SpinnerSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-spinner',
  templateUrl: './spinner.component.html',
  styleUrl: './spinner.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SpinnerComponent {
  @Input() size: SpinnerSize = 'md';
  @Input() label?: string;
  @Input() overlay = false;

  private readonly sizeMap: Record<SpinnerSize, string> = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-[3px]',
    lg: 'w-12 h-12 border-4'
  };

  get spinnerClasses(): string {
    return this.sizeMap[this.size] ?? this.sizeMap.md;
  }
}
