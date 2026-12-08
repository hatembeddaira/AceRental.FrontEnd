import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login.component',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly mode = signal<'login' | 'register'>('login');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(8)
      ]
    ],
    confirmPassword: ['']
  });

  setMode(mode: 'login' | 'register'): void {
    this.mode.set(mode);
    this.error.set(null);
    this.success.set(null);

    const name = this.form.controls.name;
    const confirmPassword = this.form.controls.confirmPassword;

    if (mode === 'register') {
      name.addValidators(Validators.required);
      confirmPassword.addValidators(Validators.required);
    } else {
      name.removeValidators(Validators.required);
      confirmPassword.removeValidators(Validators.required);
    }

    name.updateValueAndValidity();
    confirmPassword.updateValueAndValidity();
  }

  async submit(): Promise<void> {
    this.error.set(null);
    this.success.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (
      this.mode() === 'register' &&
      this.form.controls.password.value !==
        this.form.controls.confirmPassword.value
    ) {
      this.error.set('Les mots de passe ne correspondent pas.');
      return;
    }

    this.loading.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      if (this.mode() === 'login') {
        await this.auth.loginWithPassword(email, password);
      } else {
        // L'inscription connecte l'utilisateur et crée sa fiche client AceRental.
        await this.auth.registerWithApplication(email, password, this.form.controls.name.value);
      }
      const returnUrl = this.auth.safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
      await this.router.navigateByUrl(returnUrl ?? this.auth.homeUrl);
    } catch (error) {
      if (error instanceof Error) {
        this.error.set(error.message);
      } else {
        this.error.set('Échec de la connexion.');
      }
    } finally {
      this.loading.set(false);
    }
  }

  loginWithGoogle(): void {
    this.error.set(null);

    // TODO: déclencher Google OAuth
    console.log('Google OAuth');
  }
}
