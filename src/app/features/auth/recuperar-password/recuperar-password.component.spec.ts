import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '@core/services/auth.service';
import { ApiError } from '@core/util/api-error';
import { RecuperarPasswordComponent } from './recuperar-password.component';

describe('RecuperarPasswordComponent', () => {
  let recuperarPassword: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<RecuperarPasswordComponent>;
  let elemento: HTMLElement;

  async function enviarCon(email: string): Promise<void> {
    const campo = elemento.querySelector('#recuperar-email') as HTMLInputElement;
    campo.value = email;
    campo.dispatchEvent(new Event('input'));
    elemento
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    recuperarPassword = vi.fn();

    TestBed.configureTestingModule({
      imports: [RecuperarPasswordComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: { recuperarPassword } }]
    });

    fixture = TestBed.createComponent(RecuperarPasswordComponent);
    elemento = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('no envía un correo mal escrito', async () => {
    await enviarCon('no-es-un-correo');

    expect(recuperarPassword).not.toHaveBeenCalled();
    expect(elemento.textContent).toContain('Correo electrónico no válido');
  });

  it('pide el enlace y avisa de que revise el correo', async () => {
    recuperarPassword.mockReturnValue(of(undefined));

    await enviarCon('laura@cliente.example');

    expect(recuperarPassword).toHaveBeenCalledWith('laura@cliente.example');
    expect(elemento.textContent).toContain('Revisa tu correo');
    expect(elemento.textContent).toContain('laura@cliente.example');
  });

  it('muestra el error del servidor si falla', async () => {
    recuperarPassword.mockReturnValue(
      throwError(() => new ApiError(429, 'DEMASIADOS_INTENTOS', 'Demasiados intentos.'))
    );

    await enviarCon('laura@cliente.example');

    expect(elemento.querySelector('[role="alert"]')?.textContent).toContain('Demasiados intentos.');
  });
});
