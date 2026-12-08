import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NewsletterService } from '../../../services/newsletter.service';

type Status = 'idle' | 'loading' | 'success' | 'invalid' | 'error';

@Component({
  selector: 'app-newsletter-unsubscribe',
  imports: [RouterLink],
  templateUrl: './newsletter-unsubscribe.component.html',
})
export class NewsletterUnsubscribeComponent {
  private readonly newsletter = inject(NewsletterService);
  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');

  readonly status = signal<Status>(this.token ? 'idle' : 'invalid');

  confirm(): void {
    if (!this.token || this.status() === 'loading') return;

    this.status.set('loading');
    this.newsletter.unsubscribe(this.token).subscribe({
      next: () => this.status.set('success'),
      error: (error: HttpErrorResponse) =>
        this.status.set(error.status === 404 || error.status === 400 ? 'invalid' : 'error'),
    });
  }
}
