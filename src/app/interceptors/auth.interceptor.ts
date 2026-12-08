
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  // No modificar peticiones que no sean de la API
  if (!req.url.includes('/api/')) {
    return next(req);
  }

  // No enviar token en los endpoints públicos
  if (
    req.url.includes('/api/auth/login') ||
    req.url.includes('/api/auth/public-key') ||
    req.url.includes('/api/auth/version')
  ) {
    return next(req);
  }

  // Recuperar sesión
  const sesionGuardada = sessionStorage.getItem('posctvm_usuario');

  if (!sesionGuardada) {
    return next(req);
  }

  try {
    const usuario = JSON.parse(sesionGuardada);
    const token = usuario.token;

    if (!token) {
      return next(req);
    }

    // Agregar JWT automáticamente
    const requestConToken = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });

    return next(requestConToken);

  } catch {
    return next(req);
  }
};
