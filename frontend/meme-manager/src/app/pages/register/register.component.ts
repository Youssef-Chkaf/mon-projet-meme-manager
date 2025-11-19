import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../shared/services/auth.service';
import { RegisterData } from '../../shared/interfaces/user';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  private readonly fb = new FormBuilder();

  form = this.fb.group({
    first_name: ['', Validators.required],
    last_name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  isLoading = false;
  errorMessage = '';

  constructor(private auth: AuthService, private router: Router) {}

  async submit(): Promise<void> {
    if (this.form.invalid) return;

    const formValue = this.form.getRawValue();
    if (!formValue.email || !formValue.password) return;

    this.isLoading = true;
    this.errorMessage = '';

    try {
      await this.auth.register(formValue as RegisterData);
      await this.auth.login({ email: formValue.email, password: formValue.password });
      this.router.navigate(['/gallery']);
    } catch (error: any) {
      this.errorMessage = error?.message ?? 'Inscription impossible.';
    } finally {
      this.isLoading = false;
    }
  }
}