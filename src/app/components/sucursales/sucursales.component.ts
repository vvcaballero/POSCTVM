
import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Sucursal } from '../../interfaces/sucursales';
import { SucursalesService } from '../../services/sucursales/sucursales.service';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'app-sucursales',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './sucursales.component.html',
  styleUrl: './sucursales.component.css'
})
export class SucursalesComponent implements OnInit {

  sucursales = signal<Sucursal[]>([]);
  busqueda = signal('');

  mostrarFormulario = signal(false);
  editando = signal(false);
  cargando = signal(false);
  guardando = signal(false);

  sucursal: Sucursal = this.sucursalVacia();

  sucursalesFiltradas = computed(() => {
    const texto = this.normalizar(this.busqueda());

    if (!texto) {
      return this.sucursales();
    }

    return this.sucursales().filter(s => {
      const valores = [
        s.id,
        s.codigo,
        s.nombre,
        s.direccion,
        s.telefono,
        s.esPrincipal ? 'principal' : '',
        s.activa ? 'activa' : 'inactiva'
      ];

      return valores.some(valor =>
        this.normalizar(String(valor ?? '')).includes(texto)
      );
    });
  });

  totalActivas = computed(() =>
    this.sucursales().filter(s => s.activa).length
  );

  totalInactivas = computed(() =>
    this.sucursales().filter(s => !s.activa).length
  );

  constructor(
    private sucursalesService: SucursalesService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    if (!this.esAdmin()) {
      return;
    }

    this.listarSucursales();
  }

  private normalizar(valor: string): string {
    return valor
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  sucursalVacia(): Sucursal {
    return {
      codigo: '',
      nombre: '',
      direccion: '',
      telefono: '',
      esPrincipal: false,
      activa: true
    };
  }

  listarSucursales(): void {
    this.cargando.set(true);

    this.sucursalesService.getSucursales().subscribe({
      next: response => {
        if (response.mensaje === 'OK' && Array.isArray(response.body)) {
          this.sucursales.set(response.body);
        } else {
          alert(response.mensaje || 'No fue posible obtener las sucursales.');
        }

        this.cargando.set(false);
      },
      error: err => {
        console.error('Error al consultar sucursales:', err);
        this.cargando.set(false);
        alert(err.error?.mensaje || 'No fue posible consultar las sucursales.');
      }
    });
  }

  nuevaSucursal(): void {
    this.sucursal = this.sucursalVacia();
    this.editando.set(false);
    this.mostrarFormulario.set(true);
  }

  editarSucursal(sucursal: Sucursal): void {
    this.sucursal = { ...sucursal };
    this.editando.set(true);
    this.mostrarFormulario.set(true);
  }

  guardarSucursal(): void {

    if (
      !this.sucursal.codigo.trim() ||
      !this.sucursal.nombre.trim()
    ) {
      alert('El código y el nombre son obligatorios.');
      return;
    }

    if (this.guardando()) {
      return;
    }

    this.guardando.set(true);

    const request: Sucursal = {
      ...this.sucursal,
      codigo: this.sucursal.codigo.trim().toUpperCase(),
      nombre: this.sucursal.nombre.trim(),
      direccion: this.sucursal.direccion?.trim() || '',
      telefono: this.sucursal.telefono?.trim() || ''
    };

    if (this.editando() && this.sucursal.id) {

      this.sucursalesService.actualizarSucursal(
        this.sucursal.id,
        request
      ).subscribe({
        next: response => {
          this.guardando.set(false);

          if (response.body) {
            alert('Sucursal actualizada correctamente.');
            this.cancelarFormulario();
            this.listarSucursales();
          } else {
            alert(response.mensaje || 'No fue posible actualizar la sucursal.');
          }
        },
        error: err => {
          this.guardando.set(false);
          console.error('Error al actualizar sucursal:', err);
          alert(err.error?.mensaje || 'No fue posible actualizar la sucursal.');
        }
      });

    } else {

      this.sucursalesService.crearSucursal(request).subscribe({
        next: response => {
          this.guardando.set(false);

          if (response.body) {
            alert('Sucursal registrada correctamente.');
            this.cancelarFormulario();
            this.listarSucursales();
          } else {
            alert(response.mensaje || 'No fue posible registrar la sucursal.');
          }
        },
        error: err => {
          this.guardando.set(false);
          console.error('Error al registrar sucursal:', err);
          alert(err.error?.mensaje || 'No fue posible registrar la sucursal.');
        }
      });

    }
  }

  desactivarSucursal(sucursal: Sucursal): void {

    if (!sucursal.id) {
      return;
    }

    if (sucursal.esPrincipal) {
      alert('No se puede desactivar la sucursal principal.');
      return;
    }

    if (!confirm(`¿Deseas desactivar la sucursal "${sucursal.nombre}"?`)) {
      return;
    }

    this.sucursalesService.eliminarSucursal(sucursal.id).subscribe({
      next: response => {
        if (response.body) {
          alert('Sucursal desactivada correctamente.');
          this.listarSucursales();
        } else {
          alert(response.mensaje || 'No fue posible desactivar la sucursal.');
        }
      },
      error: err => {
        console.error('Error al desactivar sucursal:', err);
        alert(err.error?.mensaje || 'No fue posible desactivar la sucursal.');
      }
    });
  }

  activarSucursal(sucursal: Sucursal): void {

    if (!sucursal.id || sucursal.esPrincipal) {
      return;
    }

    if (!confirm(`¿Deseas activar nuevamente "${sucursal.nombre}"?`)) {
      return;
    }

    const request: Sucursal = {
      ...sucursal,
      activa: true
    };

    this.sucursalesService.actualizarSucursal(
      sucursal.id,
      request
    ).subscribe({
      next: response => {
        if (response.body) {
          alert('Sucursal activada correctamente.');
          this.listarSucursales();
        } else {
          alert(response.mensaje || 'No fue posible activar la sucursal.');
        }
      },
      error: err => {
        console.error('Error al activar sucursal:', err);
        alert(err.error?.mensaje || 'No fue posible activar la sucursal.');
      }
    });
  }

  cancelarFormulario(): void {
    this.mostrarFormulario.set(false);
    this.editando.set(false);
    this.sucursal = this.sucursalVacia();
  }

  esAdmin(): boolean {
    return this.authService
      .getUsuarioActual()
      ?.rol?.toUpperCase() === 'ADMIN';
  }
}
