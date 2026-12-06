import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '@core/services/auth.service';
import { aApiError, ApiError } from '@core/util/api-error';
import { aplicarErroresServidor, campoConError } from '@core/util/formularios';
import { passwordsCoincidenValidator, passwordValidator } from '@core/util/validadores';
import { ErroresCampoComponent } from '@shared/components/errores-campo/errores-campo.component';
import { LogoComponent } from '@shared/components/logo/logo.component';

const ENLACE_INCOMPLETO = 'El enlace no es válido. Pide uno nuevo.';

@Component({
  selector: 'app-restablecer-password',
  imports: [ErroresCampoComponent, LogoComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './restablecer-password.component.html',
  styleUrl: './restablecer-password.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RestablecerPasswordComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly campoConError = campoConError;
  protected readonly mensajesRepetida = { noCoinciden: 'Las contraseñas no coinciden' };

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      password: ['', [Validators.required, passwordValidator]],
      repetida: ['', [Validators.required]]
    },
    { validators: passwordsCoincidenValidator('password', 'repetida') }
  );

  protected readonly estado = signal<'formulario' | 'hecho' | 'enlace-invalido'>('formulario');
  protected readonly enviando = signal(false);
  protected readonly errorGeneral = signal<string | null>(null);
  protected readonly errorEnlace = signal(ENLACE_INCOMPLETO);

  private token = '';

  ngOnInit(): void {
    this.token = this.ruta.snapshot.queryParamMap.get('token') ?? '';
    if (this.token === '') {
      this.estado.set('enlace-invalido');
    }
  }

  protected enviar(): void {
    this.errorGeneral.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);

    this.auth
      .restablecerPassword(this.token, this.form.getRawValue().password)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => this.estado.set('hecho'),
        error: (error: unknown) => this.mostrarError(aApiError(error))
      });
  }

  private mostrarError(error: ApiError): void {
    if (error.codigo === 'TOKEN_INVALIDO') {
      this.errorEnlace.set(error.mensaje);
      this.estado.set('enlace-invalido');
      return;
    }

    const sinCampo = aplicarErroresServidor(this.form, error);

    if (sinCampo.length > 0) {
      this.errorGeneral.set(sinCampo.map((detalle) => detalle.mensaje).join('. '));
    } else if (error.detalles.length === 0) {
      this.errorGeneral.set(error.mensaje);
    }
  }
}
