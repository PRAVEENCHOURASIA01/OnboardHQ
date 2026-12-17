import type { Metadata } from "next";
import { Logo } from "@/components/shared/logo";
import { getDemoLogin } from "@/lib/demo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <Logo className="mb-8 justify-center" />
        <div className="bg-card rounded-xl border p-6 shadow-sm">
          <h1 className="text-lg font-semibold tracking-tight">Sign in to your workspace</h1>
          <p className="text-muted-foreground mt-1 text-sm">Onboarding team access only. Accounts are created by an administrator.</p>
          <LoginForm next={typeof next === "string" ? next : undefined} demo={getDemoLogin() ?? undefined} />
        </div>
        <p className="text-muted-foreground mt-6 text-center text-xs">Client onboarding hub for e-commerce SaaS teams</p>
      </div>
    </main>
  );
}
