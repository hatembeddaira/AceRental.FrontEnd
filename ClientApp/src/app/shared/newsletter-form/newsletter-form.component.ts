import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { NewsletterService } from '../../services/newsletter.service';

type Status = 'idle' | 'loading' | 'success' | 'error';

@Component({
  selector: 'app-newsletter-form',
  templateUrl: './newsletter-form.component.html',
  styleUrl: './newsletter-form.component.css',
})
export class NewsletterFormComponent {
  private readonly newsletter = inject(NewsletterService);

  readonly email = signal('');
  readonly status = signal<Status>('idle');
  readonly message = signal('');

  submit(event: Event): void {
    event.preventDefault();
    if (this.status() === 'loading') return;

    this.status.set('loading');
    this.message.set('');
    this.newsletter.subscribe(this.email().trim()).subscribe({
      next: () => {
        this.status.set('success');
        this.message.set('Merci ! Votre inscription est bien prise en compte.');
        this.email.set('');
      },
      error: (error: HttpErrorResponse) => {
        this.status.set('error');
        this.message.set(this.errorMessage(error));
      },
    });
  }

  private errorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'Impossible de joindre le serveur. Réessayez plus tard.';
      case 422:
        return "Cette adresse e-mail n'est pas valide.";
      case 429:
        return 'Trop de tentatives. Réessayez dans une minute.';
      default:
        return 'Une erreur est survenue. Réessayez plus tard.';
    }
  }
}
