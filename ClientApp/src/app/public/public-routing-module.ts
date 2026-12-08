import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard, requirePermission } from '../core/auth.guard';
import { RESERVATION_READ_PERMISSION } from '../core/permissions';

const routes: Routes = [
  {
    path: '',
    children: [
      {
        path: 'newsletter/desinscription',
        data: {
          breadcrumb: 'Désinscription',
          breadcrumbParents: [{ label: 'Acceuil', url: '/' }],
        },
        loadComponent: () =>
          import('./features/newsletter-unsubscribe/newsletter-unsubscribe.component').then(
            (m) => m.NewsletterUnsubscribeComponent,
          ),
      },
      {
        path: 'reservations',
        canActivate: [authGuard, requirePermission(RESERVATION_READ_PERMISSION)],
        loadComponent: () =>
          import('./features/reservations-client/reservations-client.component').then(
            (m) => m.ReservationsClientComponent,
          ),
      },
      {
        path: 'reservation',
        canActivate: [authGuard, requirePermission(RESERVATION_READ_PERMISSION)],
        loadComponent: () =>
          import('./../admin/features/reservation/reservation.component').then(
            (m) => m.ReservationComponent,
          ),
      },
      {
        path: 'reservation/:id',
        canActivate: [authGuard, requirePermission(RESERVATION_READ_PERMISSION)],
        loadComponent: () =>
          import('./../admin/features/reservation/reservation.component').then(
            (m) => m.ReservationComponent,
          ),
      },
      {
        path: '',
        loadChildren: () =>
          import('./features/acceuil/acceuil-module').then((m) => m.AcceuilModule),
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PublicRoutingModule {}
