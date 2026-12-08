
export interface Sucursal {
  id?: number;
  codigo: string;
  nombre: string;
  direccion: string;
  telefono: string;
  esPrincipal: boolean;
  activa: boolean;
  creadoEn?: string;
}

export interface ResponseDTO<T> {
  mensaje: string;
  body: T;
}
