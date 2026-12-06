import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '@core/services/auth.service';
import { mensajeDeError } from '@core/util/api-error';
import { campoConError } from '@core/util/formularios';
import { ErroresCampoComponent } from '@shared/components/errores-campo/errores-campo.component';
import { LogoComponent } from '@shared/components/logo/logo.component';

@Component({
  selector: 'app-recuperar-password',
  imports: [ErroresCampoComponent, LogoComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './recuperar-password.component.html',
  styleUrl: './recuperar-password.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RecuperarPasswordComponent {
  private readonly auth = inject(AuthService);

  protected readonly campoConError = campoConError;

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]]
  });

  protected readonly enviando = signal(false);
  protected readonly errorGeneral = signal<string | null>(null);
  // El servidor responde igual exista o no la cuenta: aquí tampoco se distingue
  protected readonly correoEnviado = signal<string | null>(null);

  protected enviar(): void {
    this.errorGeneral.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    const { email } = this.form.getRawValue();

    this.auth
      .recuperarPassword(email)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => this.correoEnviado.set(email),
        error: (error: unknown) => this.errorGeneral.set(mensajeDeError(error))
      });
  }
}
