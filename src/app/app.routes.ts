
import { Routes } from '@angular/router';

import { LoginComponent } from './components/login/login.component';
import { UsuariosComponent } from './components/usuarios/usuarios.component';
import { ProductosComponent } from './components/productos/productos.component';
import { ClientesComponent } from './components/clientes/clientes.component';
import { CategoriasComponent } from './components/categorias/categorias.component';
import { InventarioComponent } from './components/inventario/inventario.component';
import { VentasComponent } from './components/ventas/ventas.component';
import { PuntoVentaComponent } from './components/punto-venta/punto-venta.component';
import { ReportesComponent } from './components/reportes/reportes.component';
import { ConfiguracionComponent } from './components/configuracion/configuracion.component';
import { PedidosClientesComponent } from './components/pedidos-clientes/pedidos-clientes.component';

import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';

import { permisosGuard } from './guards/permisos.guard';
import { SucursalesComponent } from './components/sucursales/sucursales.component';
import { adminGuard } from './guards/admin.guard';


export const routes: Routes = [

  {
    path: 'login',
    component: LoginComponent
  },

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: '',
    component: MainLayoutComponent,
    canActivateChild: [permisosGuard],

    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'productos', component: ProductosComponent },
      { path: 'categorias', component: CategoriasComponent },
      { path: 'clientes', component: ClientesComponent },
      { path: 'usuarios', component: UsuariosComponent },
      { path: 'sucursales',  component: SucursalesComponent, canActivate: [adminGuard]},
      { path: 'inventario', component: InventarioComponent },
      { path: 'punto-venta', component: PuntoVentaComponent },
      { path: 'ventas', component: VentasComponent },
      { path: 'pedidos-clientes', component: PedidosClientesComponent },
      { path: 'reportes', component: ReportesComponent },
      { path: 'configuracion', component: ConfiguracionComponent }
    ]
  },

  {
    path: '**',
    redirectTo: 'login'
  }

];
