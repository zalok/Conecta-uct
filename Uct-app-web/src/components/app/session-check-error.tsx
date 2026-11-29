"use client";

import { Button } from '@/components/ui/button';

export function SessionCheckError() {
  return (
    <main className="mx-auto max-w-lg p-5 text-uct-base-text">
      <h1 className="font-heading text-xl font-bold">No pudimos comprobar tu sesión</h1>
      <p role="alert" className="mt-3">Comprueba tu conexión e inténtalo nuevamente.</p>
      <Button type="button" className="mt-4 min-h-11" onClick={() => window.location.reload()}>
        Reintentar
      </Button>
    </main>
  );
}
