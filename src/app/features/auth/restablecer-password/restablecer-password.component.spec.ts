import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '@core/services/auth.service';
import { ApiError } from '@core/util/api-error';
import { RestablecerPasswordComponent } from './restablecer-password.component';

describe('RestablecerPasswordComponent', () => {
  let restablecerPassword: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<RestablecerPasswordComponent>;
  let elemento: HTMLElement;

  async function abrir(consulta: Record<string, string>): Promise<void> {
    TestBed.configureTestingModule({
      imports: [RestablecerPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { restablecerPassword } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(consulta) } }
        }
      ]
    });

    fixture = TestBed.createComponent(RestablecerPasswordComponent);
    elemento = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function escribir(selector: string, valor: string): void {
    const campo = elemento.querySelector(selector) as HTMLInputElement;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  async function enviarCon(password: string, repetida: string): Promise<void> {
    escribir('#restablecer-password', password);
    escribir('#restablecer-repetida', repetida);
    elemento
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  beforeEach(() => {
    restablecerPassword = vi.fn();
  });

  it('sin token no muestra el formulario', async () => {
    await abrir({});

    expect(elemento.querySelector('form')).toBeNull();
    expect(elemento.textContent).toContain('Pedir un enlace nuevo');
  });

  it('no envía si las contraseñas no coinciden', async () => {
    await abrir({ token: 'abc' });

    await enviarCon('ClaveNueva456', 'ClaveDistinta789');

    expect(restablecerPassword).not.toHaveBeenCalled();
    expect(elemento.textContent).toContain('Las contraseñas no coinciden');
  });

  it('no envía una contraseña de menos de 8 caracteres', async () => {
    await abrir({ token: 'abc' });

    await enviarCon('corta', 'corta');

    expect(restablecerPassword).not.toHaveBeenCalled();
    expect(elemento.textContent).toContain('Debe tener al menos 8 caracteres');
  });

  it('cambia la contraseña con el token del enlace', async () => {
    restablecerPassword.mockReturnValue(of(undefined));
    await abrir({ token: 'abc' });

    await enviarCon('ClaveNueva456', 'ClaveNueva456');

    expect(restablecerPassword).toHaveBeenCalledWith('abc', 'ClaveNueva456');
    expect(elemento.textContent).toContain('Contraseña cambiada');
  });

  it('si el enlace ha caducado lo explica y ofrece pedir otro', async () => {
    const mensaje = 'El enlace no es válido o ha caducado.';
    restablecerPassword.mockReturnValue(
      throwError(() => new ApiError(400, 'TOKEN_INVALIDO', mensaje))
    );
    await abrir({ token: 'abc' });

    await enviarCon('ClaveNueva456', 'ClaveNueva456');

    expect(elemento.textContent).toContain(mensaje);
    expect(elemento.textContent).toContain('Pedir un enlace nuevo');
  });
});
