"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from 'next/navigation';
import { ArrowLeft, CircleAlert, Eye, EyeOff, LogOut } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { PwaInstallCard } from "@/components/app/pwa-install-card";
import { usePrefersReducedMotion } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AcademicResult } from "./academic-result";
import { authErrorMessage, authRequest, AuthRequestError, type PortalSession } from "./client";
import { clearAppointmentsStore } from "@/hooks/use-appointments";
import { clearOfflineSnapshot } from "@/lib/offline-snapshot";

export function LoginView() {
  const router = useRouter();
  const reduceMotion = usePrefersReducedMotion();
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
  const showSplitLogin = phase !== "checking" && !session;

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
    const input = { email: String(data.get("email") ?? "").trim().toLowerCase(), password: String(data.get("password") ?? "") };
    (form.elements.namedItem("password") as HTMLInputElement).value = "";
    setPasswordRevision(value => value + 1); setShowPassword(false); setError(null); setPhase("login");
    const startedAt = performance.now();
    const controller = new AbortController(); active.current = controller;
    try {
      await authRequest("login", input, controller.signal);
      // Pausa visual del prototipo; no representa una sincronización con UCT.
      await new Promise(resolve => setTimeout(resolve, Math.max(0, 1200 - (performance.now() - startedAt))));
      if (!controller.signal.aborted) { router.replace('/'); router.refresh(); }
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError({ message: authErrorMessage(cause), reference: cause instanceof AuthRequestError ? cause.requestId : undefined });
        setPhase("idle");
      }
    }
  }
  async function logout() {
    if (busy) return;
    setError(null); setPhase("logout");
    const controller = new AbortController(); active.current = controller;
    try { await authRequest("logout", undefined, controller.signal); clearOfflineSnapshot(); clearAppointmentsStore(); if (!controller.signal.aborted) setSession(null); }
    catch (cause) { if (!controller.signal.aborted) setError({ message: authErrorMessage(cause) }); }
    finally { if (!controller.signal.aborted) setPhase("idle"); }
  }

  return <div className="relative isolate min-h-dvh bg-uct-navy bg-cover bg-center bg-no-repeat pb-safe pt-safe text-uct-base-text sm:bg-cover" style={{ backgroundImage: "url('https://www.uct.cl/content/uploads/campus500x770.jpg')" }}>
    <AnimatePresence>
      {phase === "login" && <motion.div
        key="login-loading"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-uct-bg px-5 text-uct-base-text"
        role="status" aria-live="polite" aria-label="Cargando tus datos"
      >
        <motion.div initial={{ y: reduceMotion ? 0 : 12 }} animate={{ y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.3, ease: "easeOut" }} className="flex flex-col items-center gap-6">
          <Image src="/images/uct_animated_logo.gif" alt="" width={240} height={240} unoptimized className={cn("size-60 max-w-full object-contain motion-reduce:hidden", reduceMotion && "hidden")} />
          <div className={cn("hidden rounded-xl bg-uct-navy p-4 motion-reduce:block", reduceMotion && "block")}><Image src="/images/logouct_blanco.png" alt="" width={180} height={52} className="h-auto w-44" /></div>
          <p aria-hidden="true" className="font-heading text-lg font-semibold">Cargando tus datos…</p>
        </motion.div>
      </motion.div>}
    </AnimatePresence>
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-br from-uct-navy/80 via-uct-navy/60 to-uct-navy/85" />
    <main
      className={cn(
        "mx-auto flex min-h-dvh w-full flex-col justify-center px-5 py-10",
        session ? "max-w-xl lg:max-w-3xl" : showSplitLogin ? "max-w-md lg:max-w-4xl" : "max-w-md",
      )}
    >
      <Image
        src="/images/logouct_blanco.png"
        alt="Universidad Católica de Temuco"
        width={180}
        height={52}
        priority
        className={cn("mx-auto mb-8 h-auto w-44", showSplitLogin && "lg:hidden")}
      />
      {session && <Link href="/" className="mb-4 inline-flex min-h-11 w-fit items-center gap-2 rounded-xl bg-uct-navy/85 px-3 text-sm font-semibold text-white underline-offset-4 hover:bg-uct-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><ArrowLeft className="size-4" aria-hidden="true" />Entrar al portal</Link>}
      {showSplitLogin ? (
        <div className="rounded-2xl overflow-hidden bg-uct-card shadow-lg lg:grid lg:grid-cols-12">
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-uct-navy p-8 text-white">
            <Image src="/images/logouct_blanco.png" alt="" width={180} height={52} priority className="h-auto w-40" />
            <div className="space-y-3">
              <p className="font-heading text-2xl font-bold tracking-tight">Conecta UCT</p>
              <p className="text-sm text-white/85 leading-relaxed">
                Horarios, campus, notas y atención docente en un solo lugar.
              </p>
            </div>
            <p className="text-xs text-white/75">Universidad Católica de Temuco</p>
          </div>
          <div className="p-5 sm:p-8 lg:col-span-7">
            {error && <div ref={errorBox} role="alert" tabIndex={-1} className="mb-6 flex gap-3 rounded-xl border border-destructive p-4 text-base leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-uct-primary">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-uct-danger-text" aria-hidden="true" /><div><p>{error.message}</p>{error.reference && <p className="mt-2 break-all text-xs text-uct-text-secondary">Referencia: {error.reference}</p>}</div>
            </div>}
            <h1 ref={loginHeading} tabIndex={-1} className="text-center lg:text-left font-heading text-2xl font-bold tracking-tight outline-none">Iniciar sesión</h1>
            <form onSubmit={submit} className="mt-7 space-y-5" aria-busy={phase === "login"}>
              <fieldset disabled={busy} className="space-y-5">
                <legend className="sr-only">Credenciales de acceso</legend>
                <div className="space-y-2"><label htmlFor="login-email" className="block text-base font-medium">Correo institucional</label><Input id="login-email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={120} className="h-12 rounded-xl border-uct-text-secondary px-3 md:text-base" /></div>
                <div className="space-y-2"><label htmlFor="login-password" className="block text-base font-medium">Contraseña</label><div className="relative"><Input key={passwordRevision} id="login-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required maxLength={1024} className="h-12 rounded-xl border-uct-text-secondary pl-3 pr-12 md:text-base" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label="Mostrar contraseña" aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex min-h-11 w-12 items-center justify-center rounded-xl text-uct-text-secondary focus-visible:outline-2 focus-visible:outline-uct-primary cursor-pointer">{showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}</button></div></div>
                <Button type="submit" disabled={busy} className="h-auto min-h-12 w-full whitespace-normal rounded-xl bg-uct-navy py-2.5 text-center text-base font-semibold text-primary-foreground hover:bg-uct-navy/90 cursor-pointer">{phase === "login" ? "Validando tu cuenta…" : "Iniciar sesión"}</Button>
              </fieldset>
              <p role="status" aria-live="polite" className="sr-only">{phase === "login" ? "Iniciando sesión…" : ""}</p>
            </form>
            <div inert={busy}>
              <PwaInstallCard />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-uct-card p-5 shadow-lg sm:p-7">
          {error && <div ref={errorBox} role="alert" tabIndex={-1} className="mb-6 flex gap-3 rounded-xl border border-destructive p-4 text-base leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-uct-primary">
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-uct-danger-text" aria-hidden="true" /><div><p>{error.message}</p>{error.reference && <p className="mt-2 break-all text-xs text-uct-text-secondary">Referencia: {error.reference}</p>}</div>
          </div>}
          {phase === "checking" ? <div role="status" aria-label="Comprobando tu sesión" className="space-y-5"><Skeleton className="h-8 w-3/4 motion-reduce:animate-none" /><Skeleton className="h-4 w-full motion-reduce:animate-none" /><Skeleton className="h-12 w-full motion-reduce:animate-none" /><Skeleton className="h-12 w-full motion-reduce:animate-none" /><p className="text-sm text-uct-text-secondary">Comprobando tu sesión…</p></div>
            : session ? <><AcademicResult session={session} headingRef={resultHeading} /><Button onClick={logout} disabled={busy} variant="outline" className="mt-6 h-auto min-h-12 w-full whitespace-normal py-2.5 text-center text-base cursor-pointer"><LogOut aria-hidden="true" />{phase === "logout" ? "Cerrando sesión…" : "Cerrar sesión"}</Button></>
              : null}
        </div>
      )}

    </main>
  </div>;
}
