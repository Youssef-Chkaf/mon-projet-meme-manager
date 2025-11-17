import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';

@Component({
  selector: 'app-search-bar',
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SearchBarComponent implements OnInit, OnDestroy {
  @Input() placeholder = 'Rechercher un meme...';
  @Input() debounce = 300;
  @Input() showButton = true;

  @Output() search = new EventEmitter<string>();
  @Output() submitted = new EventEmitter<string>();
  @Output() cleared = new EventEmitter<void>();

  readonly queryControl = new FormControl('', { nonNullable: true });

  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.queryControl.valueChanges
      .pipe(debounceTime(this.debounce), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((value) => this.search.emit(value.trim()));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSubmit(): void {
    const value = this.queryControl.value.trim();
    this.submitted.emit(value);
  }

  clear(): void {
    if (!this.queryControl.value) {
      return;
    }
    this.queryControl.setValue('');
    this.cleared.emit();
  }
}
