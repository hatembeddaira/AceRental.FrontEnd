import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./core/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'forbidden',
    loadComponent: () =>
      import('./core/forbidden/forbidden.component').then((m) => m.ForbiddenComponent),
  },
  {
    path: '',
    loadComponent: () =>
      import('./shared/layout/layout.component').then((m) => m.LayoutComponent),
    children: [
      {
        path: '',
        loadChildren: () =>
          import('./public/public-routing-module').then((m) => m.PublicRoutingModule),
      },
      {
        path: 'backoffice',
        loadChildren: () =>
          import('./admin/admin-routing-module').then((m) => m.AdminRoutingModule),
        data: { ssr: false, prerender: false },
      },
    ],
  },
];
