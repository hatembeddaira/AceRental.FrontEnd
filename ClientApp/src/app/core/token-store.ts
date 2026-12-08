import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

interface StoredTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // epoch ms
}

const STORAGE_KEY = 'auth_tokens';

@Injectable({ providedIn: 'root' })
export class TokenStore {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly tokens = signal<StoredTokens | null>(this.read());

  readonly accessToken = computed(() => this.tokens()?.accessToken ?? null);
  readonly isAuthenticated = computed(() => {
    const t = this.tokens();
    return !!t && t.expiresAt > Date.now();
  });

  setTokens(accessToken: string, expiresInSeconds: number, refreshToken?: string): void {
    const value: StoredTokens = {
      accessToken,
      refreshToken: refreshToken ?? this.tokens()?.refreshToken,
      expiresAt: Date.now() + expiresInSeconds * 1000,
    };
    if (this.isBrowser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    }
    this.tokens.set(value);
  }

  get refreshToken(): string | undefined {
    return this.tokens()?.refreshToken;
  }

  clear(): void {
    if (this.isBrowser) {
      localStorage.removeItem(STORAGE_KEY);
    }
    this.tokens.set(null);
  }

  private read(): StoredTokens | null {
    if (!this.isBrowser) {
      return null;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as StoredTokens;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }
}
