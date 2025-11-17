import { Injectable } from '@angular/core';

type PrimitiveError = string | number | boolean;

@Injectable({ providedIn: 'root' })
export class ErrorHandlerService {
  formatMessage(error: unknown, fallback = 'Une erreur est survenue'): string {
    const messages = this.extractMessages(error);
    return messages[0] ?? fallback;
  }

  extractMessages(error: unknown): string[] {
    if (!error && error !== 0) {
      return [];
    }

    if (typeof error === 'string') {
      return [error];
    }

    if (typeof error === 'number' || typeof error === 'boolean') {
      return [String(error)];
    }

    if (Array.isArray(error)) {
      return error.flatMap((entry) => this.extractMessages(entry));
    }

    if (typeof error === 'object') {
      const messages: string[] = [];
      const typedError = error as Record<string, unknown> & { message?: string; errors?: unknown };

      if (typedError.message && typeof typedError.message === 'string') {
        messages.push(typedError.message);
      }

      if (typedError.errors) {
        messages.push(...this.extractMessages(typedError.errors));
      }

      const nested = ['error', 'detail'];
      nested.forEach((key) => {
        if (typedError[key]) {
          messages.push(...this.extractMessages(typedError[key] as unknown));
        }
      });

      return messages.length ? messages : [JSON.stringify(typedError)];
    }

    return [String(error as PrimitiveError)];
  }

  log(error: unknown, context?: string): void {
    const prefix = context ? `[${context}]` : '[ErrorHandler]';
    console.error(prefix, error);
  }
}
