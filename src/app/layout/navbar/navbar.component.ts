
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';

import { filter, timer } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../services/auth/auth.service';
import { ReportesService } from '../../services/reportes/reportes.service';
import { Sucursal } from '../../interfaces/login';

interface Notificacion {
  tipo: 'agotado' | 'stock-bajo';
  titulo: string;
  detalle: string;
  ruta: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {

  fechaActual: Date = new Date();

  tituloPagina = 'Panel de control';
  descripcionPagina = 'Bienvenido al sistema POSCTVM';

  menuUsuarioAbierto = false;
  menuNotificacionesAbierto = false;

  // =====================================================
  // SUCURSALES
  // =====================================================

  cambiandoSucursal = false;

  // IMPORTANTE:
  // Ya no es un getter.
  // Es una propiedad que conserva el ID seleccionado.
  idSucursalActiva: number = 0;

  // =====================================================
  // NOTIFICACIONES
  // =====================================================

  notificaciones: Notificacion[] = [];

  readonly maxVisibles = 5;

  private rutaInventario = '/inventario';

  constructor(
    private router: Router,
    private destroyRef: DestroyRef,
    private authService: AuthService,
    private reportesService: ReportesService,
    private elementRef: ElementRef
  ) {

    // Recuperar sucursal activa desde la sesión
    this.sincronizarSucursalActiva();

    // Actualizar título inicial
    this.actualizarTitulo(this.router.url);

    // Escuchar cambios de navegación
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(event => {

      if (event instanceof NavigationEnd) {

        this.actualizarTitulo(event.urlAfterRedirects);

        this.menuUsuarioAbierto = false;
        this.menuNotificacionesAbierto = false;

        this.cargarNotificaciones();

      }

    });

    // Carga inicial y actualización cada 2 minutos
    timer(0, 120000).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => {

      this.fechaActual = new Date();

      this.cargarNotificaciones();

    });

  }

  // =====================================================
  // SINCRONIZAR SUCURSAL ACTIVA
  // =====================================================

  private sincronizarSucursalActiva(): void {

    const usuario: any = this.authService.getUsuarioActual();

    if (!usuario) {
      this.idSucursalActiva = 0;
      return;
    }

    const id = Number(usuario.idSucursalActiva);

    this.idSucursalActiva = Number.isFinite(id) ? id : 0;

    console.log('Sucursal activa recuperada:', this.idSucursalActiva);

  }

  // =====================================================
  // SUCURSALES DISPONIBLES
  // =====================================================

  get sucursalesDisponibles(): Sucursal[] {

    const usuario: any = this.authService.getUsuarioActual();

    if (!usuario || !Array.isArray(usuario.sucursales)) {
      return [];
    }

    return usuario.sucursales;

  }


esSucursalActiva(sucursal: Sucursal): boolean {
  return Number(sucursal.id) === Number(this.idSucursalActiva);
}


  // =====================================================
  // CAMBIAR SUCURSAL
  // =====================================================

  cambiarSucursal(event: Event): void {

    const select = event.target as HTMLSelectElement;

    const idSucursal = Number(select.value);

    // Validar ID
    if (
      !Number.isInteger(idSucursal) ||
      idSucursal <= 0 ||
      this.cambiandoSucursal
    ) {

      select.value = String(this.idSucursalActiva);

      return;

    }

    // Evitar cambiar a la sucursal que ya está activa
    if (idSucursal === this.idSucursalActiva) {
      return;
    }

    // Verificar que la sucursal esté permitida
    const sucursalDisponible = this.sucursalesDisponibles.some(
      sucursal => Number(sucursal.id) === idSucursal
    );

    if (!sucursalDisponible) {

      window.alert('No tienes acceso a la sucursal seleccionada.');

      select.value = String(this.idSucursalActiva);

      return;

    }

    this.cambiandoSucursal = true;

    console.log('Solicitando cambio de sucursal:', idSucursal);

    this.authService.cambiarSucursal(idSucursal).subscribe({

      next: (response: any) => {

        console.log('Respuesta del cambio de sucursal:', response);

        // Validar respuesta
        if (!response || !response.body) {

          this.cambiandoSucursal = false;

          select.value = String(this.idSucursalActiva);

          window.alert(
            response?.mensaje ??
            'No fue posible cambiar la sucursal.'
          );

          return;

        }

        const nuevaSesion = response.body;

        const nuevaSucursalActiva = Number(
          nuevaSesion.idSucursalActiva
        );

        // Verificar que el servidor confirmó el cambio
        if (
          !Number.isInteger(nuevaSucursalActiva) ||
          nuevaSucursalActiva !== idSucursal
        ) {

          console.error('La sucursal recibida no coincide:', {
            solicitada: idSucursal,
            recibida: nuevaSucursalActiva,
            respuesta: nuevaSesion
          });

          this.cambiandoSucursal = false;

          select.value = String(this.idSucursalActiva);

          window.alert(
            'El servidor no confirmó el cambio a la sucursal seleccionada.'
          );

          return;

        }

        // Actualizar propiedad local
        this.idSucursalActiva = nuevaSucursalActiva;

        console.log(
          'Nueva sucursal activa:',
          this.idSucursalActiva
        );

        // El AuthService debe haber actualizado la sesión
        // y el token antes de devolver la respuesta.
        this.cambiandoSucursal = false;

        // Recargar para actualizar los módulos
        window.location.reload();

      },

      error: (error: any) => {

        console.error('Error al cambiar sucursal:', error);

        this.cambiandoSucursal = false;

        // Recuperar el ID que realmente está guardado
        this.sincronizarSucursalActiva();

        select.value = String(this.idSucursalActiva);

        window.alert(
          error?.error?.mensaje ??
          'No fue posible cambiar la sucursal. Intenta nuevamente.'
        );

      }

    });

  }

  // =====================================================
  // NOTIFICACIONES
  // =====================================================

  cargarNotificaciones(): void {

    if (!this.authService.getToken()) {

      this.notificaciones = [];

      return;

    }

    this.reportesService.obtenerDashboard().subscribe({

      next: (response: any) => {

        const lista: any[] = Array.isArray(
          response?.body?.productosStockBajo
        )
          ? response.body.productosStockBajo
          : [];

        this.notificaciones = lista
          .map((p): Notificacion => {

            const stock = Number(p?.stock ?? 0);

            return stock <= 0
              ? {
                  tipo: 'agotado',
                  titulo: 'Producto agotado',
                  detalle: `${p?.nombre ?? 'Producto'} · sin existencias`,
                  ruta: this.rutaInventario
                }
              : {
                  tipo: 'stock-bajo',
                  titulo: 'Stock bajo',
                  detalle: `${p?.nombre ?? 'Producto'} · quedan ${stock}`,
                  ruta: this.rutaInventario
                };

          })
          .sort((a, b) =>
            a.tipo === b.tipo
              ? 0
              : a.tipo === 'agotado'
                ? -1
                : 1
          );

      },

      error: () => {
        // Se conserva la información anterior si falla la consulta.
      }

    });

  }

  get totalNotificaciones(): number {
    return this.notificaciones.length;
  }

  get notificacionesVisibles(): Notificacion[] {
    return this.notificaciones.slice(0, this.maxVisibles);
  }

  get notificacionesOcultas(): number {
    return Math.max(
      0,
      this.notificaciones.length - this.maxVisibles
    );
  }

  alternarNotificaciones(): void {

    this.menuNotificacionesAbierto =
      !this.menuNotificacionesAbierto;

    this.menuUsuarioAbierto = false;

  }

  irANotificacion(notificacion: Notificacion): void {

    this.menuNotificacionesAbierto = false;

    this.router.navigate([notificacion.ruta]);

  }

  verInventario(): void {

    this.menuNotificacionesAbierto = false;

    this.router.navigate([this.rutaInventario]);

  }

  // =====================================================
  // USUARIO
  // =====================================================

  get nombreUsuario(): string {

    const usuario: any = this.authService.getUsuarioActual();

    return (
      usuario?.nombre ??
      usuario?.nombreUsuario ??
      usuario?.username ??
      usuario?.usuario ??
      'Usuario'
    );

  }

  get rolUsuario(): string {

    const usuario: any = this.authService.getUsuarioActual();

    const rol =
      usuario?.rol ??
      usuario?.perfil ??
      usuario?.tipoUsuario ??
      '';

    return rol
      ? this.formatearRol(String(rol))
      : 'Usuario del sistema';

  }

  private formatearRol(rol: string): string {

    const limpio = rol
      .replace('ROLE_', '')
      .replace(/_/g, ' ')
      .toLowerCase();

    return limpio.charAt(0).toUpperCase() + limpio.slice(1);

  }

  alternarMenuUsuario(): void {

    this.menuUsuarioAbierto = !this.menuUsuarioAbierto;

    this.menuNotificacionesAbierto = false;

  }

  // =====================================================
  // CERRAR MENÚS
  // =====================================================

  @HostListener('document:click', ['$event'])
  alHacerClicFuera(event: MouseEvent): void {

    const host: HTMLElement = this.elementRef.nativeElement;

    const objetivo = event.target as Node;

    const perfil = host.querySelector('.user-profile-wrapper');

    const campana = host.querySelector('.notif-wrapper');

    if (perfil && !perfil.contains(objetivo)) {
      this.menuUsuarioAbierto = false;
    }

    if (campana && !campana.contains(objetivo)) {
      this.menuNotificacionesAbierto = false;
    }

  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {

    this.menuUsuarioAbierto = false;

    this.menuNotificacionesAbierto = false;

  }

  // =====================================================
  // CERRAR SESIÓN
  // =====================================================

  cerrarSesion(): void {

    const confirmar = window.confirm(
      '¿Deseas cerrar sesión?'
    );

    if (!confirmar) {
      return;
    }

    this.authService.logout();

    this.menuUsuarioAbierto = false;

    this.menuNotificacionesAbierto = false;

    this.notificaciones = [];

    this.router.navigate(['/login']);

  }

  // =====================================================
  // TÍTULOS
  // =====================================================

  actualizarTitulo(url: string): void {

    const ruta = url.split('?')[0];

    switch (ruta) {

      case '/dashboard':
      case '/':

        this.tituloPagina = 'Panel de control';

        this.descripcionPagina = 'Bienvenido al sistema POSCTVM';

        break;

      case '/productos':

        this.tituloPagina = 'Productos';

        this.descripcionPagina = 'Administración del catálogo de productos';

        break;

      case '/usuarios':

        this.tituloPagina = 'Usuarios';

        this.descripcionPagina = 'Administración de usuarios del sistema';

        break;

      case '/ventas':

        this.tituloPagina = 'Ventas';

        this.descripcionPagina = 'Control y registro de ventas';

        break;

      case '/inventario':

        this.tituloPagina = 'Inventario';

        this.descripcionPagina = 'Control de existencias';

        break;

      case '/compras':

        this.tituloPagina = 'Compras';

        this.descripcionPagina = 'Administración de compras';

        break;

      case '/reportes':

        this.tituloPagina = 'Reportes';

        this.descripcionPagina = 'Información y estadísticas del negocio';

        break;

      case '/configuracion':

        this.tituloPagina = 'Configuración';

        this.descripcionPagina = 'Configuración general del sistema';

        break;

      case '/sucursales':

        this.tituloPagina = 'Sucursales';

        this.descripcionPagina = 'Administración de sucursales';

        break;

      default:

        this.tituloPagina = 'POSCTVM';

        this.descripcionPagina = 'Sistema Punto de Venta';

        break;

    }

  }

}
