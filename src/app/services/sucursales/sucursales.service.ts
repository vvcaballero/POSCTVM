
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Sucursal, ResponseDTO } from '../../interfaces/sucursales';
import { UsuarioSucursalAsignacion, AsignarSucursalesRequest} from '../../interfaces/usuarios';

@Injectable({
  providedIn: 'root'
})
export class SucursalesService {

  //private apiUrl = 'http://localhost:8080/api/sucursales';
    private apiUrl = 'https://ventas-pos-production-19f004a6.up.railway.app/api/sucursales';

  constructor(private http: HttpClient) {}

  // Listar todas las sucursales (ADMIN)
  getSucursales(): Observable<ResponseDTO<Sucursal[]>> {
    return this.http.get<ResponseDTO<Sucursal[]>>(
      `${this.apiUrl}/all`
    );
  }

  // Consultar sucursal por ID
  getSucursalPorId(id: number): Observable<ResponseDTO<Sucursal>> {
    return this.http.get<ResponseDTO<Sucursal>>(
      `${this.apiUrl}/${id}`
    );
  }

  // Registrar sucursal
  crearSucursal(sucursal: Sucursal): Observable<ResponseDTO<Sucursal>> {
    return this.http.post<ResponseDTO<Sucursal>>(
      this.apiUrl,
      sucursal
    );
  }

  // Actualizar sucursal
  actualizarSucursal(
    id: number,
    sucursal: Sucursal
  ): Observable<ResponseDTO<Sucursal>> {
    return this.http.put<ResponseDTO<Sucursal>>(
      `${this.apiUrl}/${id}`,
      sucursal
    );
  }

  // Desactivación lógica
  eliminarSucursal(id: number): Observable<ResponseDTO<Sucursal>> {
    return this.http.delete<ResponseDTO<Sucursal>>(
      `${this.apiUrl}/${id}`
    );
  }


getAsignacionesUsuario(idUsuario: number) {
  return this.http.get<ResponseDTO<UsuarioSucursalAsignacion[]>>(
    `${this.apiUrl}/usuario/${idUsuario}`
  );
}

asignarSucursales(
  idUsuario: number,
  request: AsignarSucursalesRequest
) {
  return this.http.put<ResponseDTO<Sucursal[]>>(
    `${this.apiUrl}/usuario/${idUsuario}`,
    request
  );
}


}
