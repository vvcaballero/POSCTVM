
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { UsuariosService } from '../../services/usuarios/usuarios.service';
import { SucursalesService } from '../../services/sucursales/sucursales.service';

import {
  Usuario,
  UsuarioSucursalAsignacion,
  AsignarSucursalesRequest
} from '../../interfaces/usuarios';

import { Sucursal } from '../../interfaces/sucursales';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './usuarios.component.html',
  styleUrl: './usuarios.component.css'
})
export class UsuariosComponent implements OnInit {

  usuarios = signal<Usuario[]>([]);

  mostrarFormulario = signal(false);
  modoEdicion = signal(false);

  // ASIGNACIÓN DE SUCURSALES
  mostrarAsignacion = signal(false);
  usuarioAsignacion = signal<Usuario | null>(null);

  sucursalesDisponibles = signal<Sucursal[]>([]);
  idsSucursalesSeleccionadas = signal<number[]>([]);
  idSucursalPredeterminada = signal<number | null>(null);

  cargandoSucursales = signal(false);
  cargandoAsignaciones = signal(false);
  guardandoAsignacion = signal(false);

  idUsuarioEditar?: number;

  usuarioFormulario: Usuario = this.nuevoUsuario();

  constructor(
    private usuariosService: UsuariosService,
    private sucursalesService: SucursalesService
  ) {}

  ngOnInit(): void {
    this.listarUsuarios();
  }

  nuevoUsuario(): Usuario {
    return {
      nombre: '',
      username: '',
      password: '',
      rol: 'CAJERO',
      activo: true
    };
  }

  // CONSULTAR TODOS LOS USUARIOS
  listarUsuarios(): void {
    this.usuariosService.getUsuarios().subscribe({
      next: (respuesta) => {
        this.usuarios.set(respuesta.body ?? []);
      },
      error: (error) => {
        console.error('Error al consultar usuarios:', error);
        alert('No se pudieron consultar los usuarios.');
      }
    });
  }

  // ABRIR FORMULARIO PARA NUEVO USUARIO
  nuevoRegistro(): void {
    this.usuarioFormulario = this.nuevoUsuario();
    this.idUsuarioEditar = undefined;

    this.modoEdicion.set(false);
    this.mostrarFormulario.set(true);
  }

  // CARGAR USUARIO PARA EDITAR
  editarUsuario(usuario: Usuario): void {
    this.idUsuarioEditar = usuario.idUsuario;

    this.usuarioFormulario = {
      idUsuario: usuario.idUsuario,
      nombre: usuario.nombre,
      username: usuario.username,
      password: '',
      rol: usuario.rol,
      activo: usuario.activo
    };

    this.modoEdicion.set(true);
    this.mostrarFormulario.set(true);
  }

  // GUARDAR USUARIO
  guardarUsuario(): void {

    if (
      !this.usuarioFormulario.nombre.trim() ||
      !this.usuarioFormulario.username.trim() ||
      !this.usuarioFormulario.rol
    ) {
      alert('Completa los campos obligatorios.');
      return;
    }

    if (
      !this.modoEdicion() &&
      !this.usuarioFormulario.password
    ) {
      alert('La contraseña es obligatoria para registrar un usuario.');
      return;
    }

    const usuario: Usuario = { ...this.usuarioFormulario };

    if (this.modoEdicion()) {

      if (!usuario.password) {
        delete usuario.password;
      }

      this.usuariosService.actualizarUsuario(
        this.idUsuarioEditar!,
        usuario
      ).subscribe({
        next: (respuesta) => {
          alert(respuesta.mensaje || 'Usuario actualizado correctamente.');
          this.cancelarFormulario();
          this.listarUsuarios();
        },
        error: (error) => {
          console.error('Error al actualizar usuario:', error);
          alert('No se pudo actualizar el usuario.');
        }
      });

    } else {

      this.usuariosService.crearUsuario(usuario).subscribe({
        next: (respuesta) => {
          alert(respuesta.mensaje || 'Usuario registrado correctamente.');
          this.cancelarFormulario();
          this.listarUsuarios();
        },
        error: (error) => {
          console.error('Error al registrar usuario:', error);
          alert('No se pudo registrar el usuario.');
        }
      });

    }
  }

  // ELIMINAR USUARIO
  eliminarUsuario(usuario: Usuario): void {

    const confirmar = confirm(
      `¿Deseas eliminar al usuario ${usuario.nombre}?`
    );

    if (!confirmar || !usuario.idUsuario) {
      return;
    }

    this.usuariosService.eliminarUsuario(usuario.idUsuario).subscribe({
      next: (respuesta) => {
        alert(respuesta.mensaje || 'Usuario eliminado correctamente.');
        this.listarUsuarios();
      },
      error: (error) => {
        console.error('Error al eliminar usuario:', error);
        alert('No se pudo eliminar el usuario.');
      }
    });
  }

  // ==========================================
  // ASIGNACIÓN DE SUCURSALES
  // ==========================================

  abrirAsignacion(usuario: Usuario): void {

    if (!usuario.idUsuario) {
      return;
    }

    this.usuarioAsignacion.set(usuario);
    this.mostrarAsignacion.set(true);

    this.idsSucursalesSeleccionadas.set([]);
    this.idSucursalPredeterminada.set(null);

    this.cargandoSucursales.set(true);
    this.cargandoAsignaciones.set(true);

    // Consultar dinámicamente todas las sucursales activas.
    this.sucursalesService.getSucursales().subscribe({

      next: (respuesta) => {

        const sucursales = respuesta.body ?? [];

        this.sucursalesDisponibles.set(
          sucursales.filter(sucursal => sucursal.activa === true)
        );

        this.cargandoSucursales.set(false);

      },

      error: (error) => {

        console.error('Error al consultar sucursales:', error);
        alert('No se pudieron consultar las sucursales.');

        this.cargandoSucursales.set(false);

      }

    });

    // Consultar las sucursales que ya tiene asignadas.
    this.sucursalesService.getAsignacionesUsuario(
      usuario.idUsuario
    ).subscribe({

      next: (respuesta) => {

        const asignaciones: UsuarioSucursalAsignacion[] =
          respuesta.body ?? [];

        const ids = asignaciones.map(
          asignacion => Number(asignacion.idSucursal)
        );

        this.idsSucursalesSeleccionadas.set(ids);

        const predeterminada = asignaciones.find(
          asignacion => asignacion.esPredeterminada
        );

        this.idSucursalPredeterminada.set(
          predeterminada
            ? Number(predeterminada.idSucursal)
            : (ids.length > 0 ? ids[0] : null)
        );

        this.cargandoAsignaciones.set(false);

      },

      error: (error) => {

        console.error('Error al consultar asignaciones:', error);

        alert('No se pudieron consultar las sucursales asignadas.');

        this.cargandoAsignaciones.set(false);

      }

    });

  }

  // SELECCIONAR O QUITAR SUCURSAL
  cambiarSucursalSeleccionada(
    idSucursal: number,
    seleccionada: boolean
  ): void {

    const ids = [...this.idsSucursalesSeleccionadas()];

    if (seleccionada) {

      if (!ids.includes(idSucursal)) {
        ids.push(idSucursal);
      }

    } else {

      const index = ids.indexOf(idSucursal);

      if (index !== -1) {
        ids.splice(index, 1);
      }

      // Si se quitó la sucursal predeterminada,
      // seleccionar otra de las que permanezcan.
      if (this.idSucursalPredeterminada() === idSucursal) {
        this.idSucursalPredeterminada.set(
          ids.length > 0 ? ids[0] : null
        );
      }

    }

    this.idsSucursalesSeleccionadas.set(ids);
  }

  // CAMBIAR SUCURSAL PREDETERMINADA
  seleccionarPredeterminada(idSucursal: number): void {

    if (!this.idsSucursalesSeleccionadas().includes(idSucursal)) {
      return;
    }

    this.idSucursalPredeterminada.set(idSucursal);
  }

  // GUARDAR ASIGNACIONES
  guardarAsignacion(): void {

    const usuario = this.usuarioAsignacion();

    if (!usuario?.idUsuario) {
      return;
    }

    const ids = this.idsSucursalesSeleccionadas();
    const predeterminada = this.idSucursalPredeterminada();

    if (ids.length === 0) {
      alert('Debes asignar al menos una sucursal.');
      return;
    }

    if (predeterminada === null || !ids.includes(predeterminada)) {
      alert('Selecciona una sucursal predeterminada.');
      return;
    }

    const request: AsignarSucursalesRequest = {
      idsSucursal: ids,
      idSucursalPredeterminada: predeterminada
    };

    this.guardandoAsignacion.set(true);

    this.sucursalesService.asignarSucursales(
      usuario.idUsuario,
      request
    ).subscribe({

      next: (respuesta) => {

        alert(
          respuesta.mensaje ||
          'Sucursales asignadas correctamente.'
        );

        this.guardandoAsignacion.set(false);
        this.cerrarAsignacion();

      },

      error: (error) => {

        console.error('Error al asignar sucursales:', error);

        alert(
          error.error?.mensaje ||
          'No se pudieron guardar las sucursales.'
        );

        this.guardandoAsignacion.set(false);

      }

    });

  }

  // CERRAR VENTANA DE ASIGNACIÓN
  cerrarAsignacion(): void {

    this.mostrarAsignacion.set(false);
    this.usuarioAsignacion.set(null);

    this.idsSucursalesSeleccionadas.set([]);
    this.idSucursalPredeterminada.set(null);

  }

  // CERRAR FORMULARIO
  cancelarFormulario(): void {

    this.mostrarFormulario.set(false);
    this.modoEdicion.set(false);

    this.idUsuarioEditar = undefined;
    this.usuarioFormulario = this.nuevoUsuario();

  }

}
