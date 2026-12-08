import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

const DEFAULT_FORBIDDEN_MESSAGE =
  "Vous n'êtes pas autorisé à accéder à cette fonctionnalité. Contactez un administrateur si vous pensez qu'il s'agit d'une erreur.";

export const forbiddenInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 403 && !router.url.startsWith('/forbidden')) {
        void router.navigateByUrl('/forbidden', {
          state: { forbiddenMessage: getForbiddenMessage(error.error) },
        });
      }

      return throwError(() => error);
    }),
  );
};

function getForbiddenMessage(body: unknown): string {
  let payload = body;
  if (typeof payload === 'string') {
    const raw = payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      return raw.trim() || DEFAULT_FORBIDDEN_MESSAGE;
    }
  }

  if (payload && typeof payload === 'object') {
    const details = payload as Record<string, unknown>;
    for (const key of ['error_description', 'detail', 'message', 'title']) {
      const value = details[key];
      if (typeof value === 'string' && value.trim()) return value;
    }
  }

  return DEFAULT_FORBIDDEN_MESSAGE;
}
