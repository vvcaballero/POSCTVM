export interface LoginRequest {
  username: string;
  password: string;
}

export interface Sucursal {
  id: number;
  codigo: string;
  nombre: string;
  esPrincipal: boolean;
}

export interface LoginResponse {
  idUsuario: number;
  nombre: string;
  username: string;
  rol: string;
  token: string;
  idSucursalActiva: number;
  sucursales: Sucursal[];
}

export interface ResponseDTO<T> {
  mensaje: string;
  body: T;
}