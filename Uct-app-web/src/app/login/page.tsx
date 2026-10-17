import type { Metadata } from "next";
import { LoginView } from "@/features/auth/login-view";

export const metadata: Metadata = {
  title: "Iniciar sesión · Conecta UCT",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function LoginPage() { return <LoginView />; }
