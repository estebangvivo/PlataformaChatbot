import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { LoginShell } from "@/components/login-shell";

export default function LoginPage() {
  return (
    <LoginShell
      title="Iniciar sesión"
      subtitle="Acceso del equipo de Regional 5."
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </LoginShell>
  );
}