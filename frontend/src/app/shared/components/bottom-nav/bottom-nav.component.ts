import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-bottom-nav',
  templateUrl: './bottom-nav.component.html',
  styleUrls: ['./bottom-nav.component.scss']
})
export class BottomNavComponent {
  private router = inject(Router);
  private authService = inject(AuthService);
  
  isAuthenticated$: Observable<boolean> = this.authService.isAuthenticated$;

  get currentRoute(): string {
    return this.router.url;
  }

  isActive(route: string): boolean {
    if (route === '/') {
      return this.router.url === '/' || this.router.url === '/gallery';
    }
    return this.router.url.startsWith(route);
  }

  navigate(route: string): void {
    this.router.navigate([route]);
  }

  onUpload(): void {
    if (this.authService.getToken()) {
      this.router.navigate(['/upload']);
    } else {
      this.router.navigate(['/login']);
    }
  }
}
