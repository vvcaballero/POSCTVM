
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, switchMap, tap } from 'rxjs';

import {
  LoginRequest,
  LoginResponse,
  ResponseDTO
} from '../../interfaces/login';

import { RsaEncryptionService } from '../security/rsa-encryption.service';

interface PublicKeyResponse {
  publicKey: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  //private apiUrl = 'http://localhost:8080/api/auth';
   private apiUrl = 'https://ventas-pos-production-19f004a6.up.railway.app/api/auth';

  private storageKey = 'posctvm_usuario';

  constructor(
    private http: HttpClient,
    private rsaEncryptionService: RsaEncryptionService
  ) {}

  login(
    datos: LoginRequest
  ): Observable<ResponseDTO<LoginResponse>> {

    return this.http.get<PublicKeyResponse>(
      `${this.apiUrl}/public-key`
    ).pipe(

      switchMap(response =>
        from(
          this.rsaEncryptionService.encryptPassword(
            datos.password,
            response.publicKey
          )
        )
      ),

      switchMap(encryptedPassword => {

        const request: LoginRequest = {
          username: datos.username,
          password: encryptedPassword
        };

        return this.http.post<ResponseDTO<LoginResponse>>(
          `${this.apiUrl}/login`,
          request
        );
      }),

      tap(response => {
        if (response.body) {
          sessionStorage.setItem(
            this.storageKey,
            JSON.stringify(response.body)
          );
        }
      })
    );
  }

  // Cambiar sucursal activa
  cambiarSucursal(
    idSucursal: number
  ): Observable<ResponseDTO<LoginResponse>> {

    return this.http.post<ResponseDTO<LoginResponse>>(
      `${this.apiUrl}/cambiar-sucursal`,
      { idSucursal }
    ).pipe(

      tap(response => {

        if (response.body) {
          // Guardar la nueva sesión y reemplazar el JWT anterior
          sessionStorage.setItem(
            this.storageKey,
            JSON.stringify(response.body)
          );
        }

      })
    );
  }

  getUsuarioActual(): LoginResponse | null {

    const usuario = sessionStorage.getItem(this.storageKey);

    if (!usuario) return null;

    try {
      return JSON.parse(usuario) as LoginResponse;
    } catch {
      sessionStorage.removeItem(this.storageKey);
      return null;
    }
  }

  getToken(): string | null {
    return this.getUsuarioActual()?.token ?? null;
  }

  logout(): void {
    sessionStorage.removeItem(this.storageKey);
  }
}
