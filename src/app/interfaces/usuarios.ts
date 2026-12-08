
export interface Usuario {
  idUsuario?: number;
  nombre: string;
  username: string;
  password?: string;
  rol: string;
  activo?: boolean;
}

export interface UsuarioSucursalAsignacion {
  idUsuario: number;
  idSucursal: number;
  esPredeterminada: boolean;
  asignadoEn?: string;
}

export interface AsignarSucursalesRequest {
  idsSucursal: number[];
  idSucursalPredeterminada: number | null;
}
