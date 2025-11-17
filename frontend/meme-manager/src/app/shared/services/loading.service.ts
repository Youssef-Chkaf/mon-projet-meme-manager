import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly loaders = new Map<string, number>();
  private readonly loadingSubject = new BehaviorSubject<boolean>(false);

  readonly isLoading$ = this.loadingSubject.asObservable();

  setLoading(key: string, isLoading: boolean): void {
    const current = this.loaders.get(key) ?? 0;
    const nextValue = Math.max(isLoading ? current + 1 : current - 1, 0);
    this.loaders.set(key, nextValue);

    this.loadingSubject.next(this.hasActiveLoaders());
  }

  trackObservable<T>(key: string, source$: Observable<T>): Observable<T> {
    this.setLoading(key, true);
    return source$.pipe(finalize(() => this.setLoading(key, false)));
  }

  reset(): void {
    this.loaders.clear();
    this.loadingSubject.next(false);
  }

  private hasActiveLoaders(): boolean {
    for (const value of this.loaders.values()) {
      if (value > 0) {
        return true;
      }
    }
    return false;
  }
}
