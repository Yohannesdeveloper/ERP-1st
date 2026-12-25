"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Eye, EyeOff, Layers, Loader2, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const { login, register } = useAuth();
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    router.prefetch("/dashboard");
  }, [router]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    company_name: "",
  });

  const update = (field: keyof typeof formData) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setFormData((previous) => ({ ...previous, [field]: event.target.value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        await login({ username: formData.username, password: formData.password });
      } else {
        await register({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          first_name: formData.first_name,
          last_name: formData.last_name,
          company_name: formData.company_name,
        });
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh">
      {/* The ledger room */}
      <section className="neu-rainbow relative hidden w-[46%] shrink-0 flex-col justify-between overflow-hidden px-10 py-10 text-white lg:flex xl:px-14">
        <div className="relative z-10 flex items-center gap-3">
          <div className="neu-accent flex size-11 items-center justify-center rounded-xl">
            <Layers className="size-5" strokeWidth={2.1} aria-hidden="true" />
          </div>
          <div>
            <p className="font-heading text-xl leading-none font-semibold text-white">Strata</p>
            <p className="mt-1 text-[10px] font-medium tracking-[0.18em] text-white/60 uppercase">
              ERP workspace
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="mb-6 h-1 w-16 rounded-full bg-accent" aria-hidden="true" />
          <h2 className="text-[clamp(2.5rem,4vw,4rem)] leading-[0.98] font-semibold text-white">
            Everything in its place.
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/70">
            Sales, stock, purchasing and money — one calm workspace, always balanced.
          </p>

          <div className="neu-raised mt-10 w-full max-w-md rounded-3xl bg-white/95 p-5 text-gray-800 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] neu-hover-glow">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Today at a glance</p>
                <p className="mt-1 font-heading text-lg font-semibold">Balance sheet</p>
              </div>
              <span className="num neu-inset-sm rounded-lg px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
                ETB
              </span>
            </div>
            <dl className="mt-3 space-y-2.5 text-[13px]">
              {[
                ["Sales posted", "128,400.00", "text-success"],
                ["Stock on hand", "1,284 units", ""],
                ["Outstanding", "24,910.00", "text-destructive"],
              ].map(([label, value, tone]) => (
                <div key={label} className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className={`num font-medium ${tone}`}>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="accent-rule mt-4" aria-hidden="true" />
            <p className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Every entry accounted for.
            </p>
          </div>
        </div>

        <p className="relative z-10 num text-[10px] tracking-[0.2em] text-white/40 uppercase">
          Strata · v2.4 · Built for the desk
        </p>
      </section>

      {/* Sign in */}
      <section className="relative flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_500px_at_50%_0%,rgba(255,255,255,0.5),transparent_65%)]" aria-hidden="true" />

        <div className="relative w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="neu-accent flex size-10 items-center justify-center rounded-xl">
              <Layers className="size-5" aria-hidden="true" />
            </div>
            <span className="font-heading text-xl font-semibold text-gradient-sunset">Strata</span>
          </div>

          <div className="enter">
            <p className="panel-kicker">{isLogin ? "Welcome back" : "Set up your workspace"}</p>
            <h1 className="mt-2 text-[clamp(1.9rem,3vw,2.5rem)] leading-tight font-semibold text-foreground">
              {isLogin ? "Sign in to Strata" : "Create your account"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {isLogin
                ? "Enter your credentials to pick up where you left off."
                : "Add your company and administrator details to begin."}
            </p>
          </div>

          <div className="neu-raised mt-8 rounded-3xl p-6 sm:p-7">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {!isLogin && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="company_name">Company name</Label>
                    <Input id="company_name" placeholder="Your company" value={formData.company_name} onChange={update("company_name")} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" placeholder="you@company.com" value={formData.email} onChange={update("email")} required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="first_name">First name</Label>
                      <Input id="first_name" placeholder="Jane" value={formData.first_name} onChange={update("first_name")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="last_name">Last name</Label>
                      <Input id="last_name" placeholder="Doe" value={formData.last_name} onChange={update("last_name")} />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input id="username" placeholder="Your username" value={formData.username} onChange={update("username")} required autoComplete="username" />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={update("password")}
                    required
                    minLength={6}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" className="mt-2 w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                    {isLogin ? "Signing in…" : "Creating account…"}
                  </>
                ) : isLogin ? (
                  "Sign in"
                ) : (
                  "Create account"
                )}
              </Button>

              <div className="accent-rule my-1" aria-hidden="true" />

              <button
                type="button"
                onClick={() => {
                  setIsLogin((value) => !value);
                  setError("");
                }}
                className="w-full text-center text-[13px] font-medium text-primary underline-offset-4 transition-colors hover:underline"
              >
                {isLogin ? "New here? Create an account" : "Already registered? Sign in"}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-[11px] text-muted-foreground">
            Strata keeps your records close and your decisions clear.
          </p>
        </div>
      </section>
    </div>
  );
}
