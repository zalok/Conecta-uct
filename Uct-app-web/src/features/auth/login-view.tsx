"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from 'next/navigation';
import { ArrowLeft, CircleAlert, Eye, EyeOff, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AcademicResult } from "./academic-result";
import { authErrorMessage, authRequest, AuthRequestError, type PortalSession } from "./client";

export function LoginView() {
  const router = useRouter();
  const [session, setSession] = useState<PortalSession | null>(null);
  const [phase, setPhase] = useState<"checking" | "idle" | "login" | "logout">("checking");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordRevision, setPasswordRevision] = useState(0);
  const [error, setError] = useState<{ message: string; reference?: string } | null>(null);
  const active = useRef<AbortController | null>(null);
  const errorBox = useRef<HTMLDivElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const loginHeading = useRef<HTMLHeadingElement>(null);
  const busy = phase === "login" || phase === "logout";

  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    authRequest("session", undefined, controller.signal).then(value => {
      if (!controller.signal.aborted) { setSession(value); setPhase("idle"); }
    }).catch(() => {
      if (!controller.signal.aborted) { setError({ message: "No pudimos comprobar tu sesión. Puedes intentar iniciar sesión nuevamente." }); setPhase("idle"); }
    });
    return () => { active.current?.abort(); };
  }, []);
  useEffect(() => { if (error) errorBox.current?.focus(); }, [error]);
  useEffect(() => {
    if (phase === "idle" && !error) (session ? resultHeading : loginHeading).current?.focus();
  }, [phase, session, error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = { email: String(data.get("email") ?? "").trim().toLowerCase(), password: String(data.get("password") ?? ""), refresh: data.get("refresh") === "on" };
    (form.elements.namedItem("password") as HTMLInputElement).value = "";
    setPasswordRevision(value => value + 1); setShowPassword(false); setError(null); setPhase("login");
    const controller = new AbortController(); active.current = controller;
    try {
      const value = await authRequest("login", input, controller.signal);
      if (!controller.signal.aborted) { setSession(value); router.replace('/'); router.refresh(); }
    } catch (cause) {
      if (!controller.signal.aborted) setError({ message: authErrorMessage(cause), reference: cause instanceof AuthRequestError ? cause.requestId : undefined });
    } finally { if (!controller.signal.aborted) setPhase("idle"); }
  }
  async function logout() {
    if (busy) return;
    setError(null); setPhase("logout");
    const controller = new AbortController(); active.current = controller;
    try { await authRequest("logout", undefined, controller.signal); if (!controller.signal.aborted) setSession(null); }
    catch (cause) { if (!controller.signal.aborted) setError({ message: authErrorMessage(cause) }); }
    finally { if (!controller.signal.aborted) setPhase("idle"); }
  }

  return <div className="min-h-dvh bg-uct-bg pb-safe text-uct-base-text">
    <header className="bg-uct-navy pt-safe text-primary-foreground">
      <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-4 px-5 py-5">
        <Image src="/images/logouct_blanco.png" alt="Universidad Católica de Temuco" width={140} height={40} priority className="h-10 w-auto" />
        <span className="font-heading text-base font-semibold">Conecta UCT</span>
      </div>
    </header>
    <main className="mx-auto w-full max-w-xl px-5 pb-10 pt-4">
      {session && <Link href="/" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-uct-base-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-uct-primary"><ArrowLeft className="size-4" aria-hidden="true" />Entrar al portal</Link>}
      <div className="rounded-xl bg-uct-card p-5 shadow-sm sm:p-7">
        {error && <div ref={errorBox} role="alert" tabIndex={-1} className="mb-6 flex gap-3 rounded-xl border border-destructive p-4 text-base leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-uct-primary">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" /><div><p>{error.message}</p>{error.reference && <p className="mt-2 break-all text-xs text-uct-text-secondary">Referencia: {error.reference}</p>}</div>
        </div>}
        {phase === "checking" ? <div role="status" aria-label="Comprobando tu sesión" className="space-y-5"><Skeleton className="h-8 w-3/4 motion-reduce:animate-none" /><Skeleton className="h-4 w-full motion-reduce:animate-none" /><Skeleton className="h-12 w-full motion-reduce:animate-none" /><Skeleton className="h-12 w-full motion-reduce:animate-none" /><p className="text-sm text-uct-text-secondary">Comprobando tu sesión…</p></div>
          : session ? <><AcademicResult session={session} headingRef={resultHeading} /><Button onClick={logout} disabled={busy} variant="outline" className="mt-6 min-h-12 w-full text-base"><LogOut aria-hidden="true" />{phase === "logout" ? "Cerrando sesión…" : "Cerrar sesión"}</Button></>
            : <>
              <h1 ref={loginHeading} tabIndex={-1} className="font-heading text-2xl font-bold tracking-tight outline-none">Inicia sesión con tu cuenta UCT</h1>
              <p className="mt-3 text-base leading-relaxed text-uct-text-secondary">Consulta tu carrera, asignaturas y asistencia con tus credenciales institucionales.</p>
              <form onSubmit={submit} className="mt-7 space-y-5" aria-busy={phase === "login"}>
                <fieldset disabled={busy} className="space-y-5">
                  <legend className="sr-only">Credenciales institucionales</legend>
                  <div className="space-y-2"><label htmlFor="login-email" className="block text-base font-medium">Correo institucional</label><Input id="login-email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={120} aria-describedby="email-help" className="h-12 rounded-xl border-uct-text-secondary px-3 md:text-base" /><p id="email-help" className="text-sm text-uct-text-secondary">Usa tu correo @alu.uct.cl o @uct.cl.</p></div>
                  <div className="space-y-2"><label htmlFor="login-password" className="block text-base font-medium">Contraseña</label><div className="relative"><Input key={passwordRevision} id="login-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required maxLength={1024} aria-describedby="password-help" className="h-12 rounded-xl border-uct-text-secondary pl-3 pr-12 md:text-base" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex min-h-11 w-12 items-center justify-center rounded-xl text-uct-text-secondary focus-visible:outline-2 focus-visible:outline-uct-primary">{showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}</button></div><p id="password-help" className="text-sm text-uct-text-secondary">Tu contraseña no se guarda en la app.</p></div>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed text-uct-text-secondary"><input type="checkbox" name="refresh" className="mt-1 size-5 shrink-0 accent-uct-primary" /><span><span className="block font-medium text-uct-base-text">Actualizar información al ingresar</span>Consulta de nuevo el portal aunque ya haya datos guardados.</span></label>
                  <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl bg-uct-navy text-base font-semibold text-primary-foreground hover:bg-uct-navy/90">{phase === "login" ? "Validando tu cuenta…" : "Iniciar sesión"}</Button>
                </fieldset>
                <p role="status" aria-live="polite" className="min-h-10 text-sm leading-relaxed text-uct-text-secondary">{phase === "login" ? "El primer acceso puede tardar mientras se consultan tus datos. Mantén esta página abierta." : "Los próximos accesos reutilizan tu información guardada, salvo que solicites actualizarla."}</p>
              </form>
            </>}
      </div>
      <p className="mt-5 text-sm leading-relaxed text-uct-text-secondary">El acceso requiere una cuenta UCT. Tu perfil y horario usan los datos del backend; los demás módulos conservan información de demostración.</p>
    </main>
  </div>;
}
