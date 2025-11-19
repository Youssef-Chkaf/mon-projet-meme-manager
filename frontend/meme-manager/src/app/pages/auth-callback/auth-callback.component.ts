import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-auth-callback',
  templateUrl: './auth-callback.component.html',
  styleUrl: './auth-callback.component.css'
})
export class AuthCallbackComponent implements OnInit {
  errorMessage = '';

  constructor(private route: ActivatedRoute, private auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(async (params) => {
      try {
        await this.auth.handleOAuthCallback(params);
        this.router.navigate(['/gallery']);
      } catch (error: any) {
        this.errorMessage = error?.message ?? 'Impossible de finaliser la connexion.';
      }
    });
  }
}