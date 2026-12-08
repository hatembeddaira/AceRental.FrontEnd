import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import * as permission from '../../core/permissions';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  /** Droits accessibles au template : `permission.RESERVATION_READ_PERMISSION`. */
  readonly permission = permission;
  readonly cart = inject(CartService);

  constructor(
    public readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  login(): void {
    this.authService.login(this.router.url || '/');
  }

  logout(): void {
    this.authService.logout();
  }

  async book(): Promise<void> {
    const reservationId = await this.cart.checkout(this.router.url || '/');
    if (reservationId) {
      this.router.navigate(['/reservation', reservationId]);
    }
  }

  get userName(): string {
    return this.authService.userName ?? 'Mon compte';
  }
}
