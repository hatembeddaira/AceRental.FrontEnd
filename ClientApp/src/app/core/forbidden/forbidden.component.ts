import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="forbidden-page" role="alert">
      <p class="forbidden-page__code">403</p>
      <h1>Accès refusé</h1>
      <p>{{ message }}</p>
      <a routerLink="/" class="btn btn--primary">Retour à l’accueil</a>
    </section>
  `,
  styles: [`
    .forbidden-page { max-width: 640px; margin: 4rem auto; padding: 2rem; text-align: center; background: #fff; border-radius: 16px; box-shadow: 0 12px 36px rgba(15, 23, 42, 0.08); }
    .forbidden-page__code { margin: 0; color: rgb(229, 179, 70); font-size: 3rem; font-weight: 800; }
    h1 { margin: 0.25rem 0 0.75rem; }
    .forbidden-page > p:not(.forbidden-page__code) { margin-bottom: 1.5rem; color: #4b5563; }
  `],
})
export class ForbiddenComponent {
  private readonly location = inject(Location);
  private readonly state = this.location.getState() as { forbiddenMessage?: string };
  readonly message = this.state?.forbiddenMessage
    ?? "Vous n'êtes pas autorisé à accéder à cette fonctionnalité. Contactez un administrateur si vous pensez qu'il s'agit d'une erreur.";
}
