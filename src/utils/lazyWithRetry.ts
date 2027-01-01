import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory();
    } catch (firstError) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      try {
        return await factory();
      } catch {
        throw firstError;
      }
    }
  });
}
