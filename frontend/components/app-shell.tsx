"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Layers, ShieldAlert } from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { CommandPalette } from "@/components/command-palette";
import { useAuth } from "@/lib/auth-context";
import { canAccessRoute } from "@/lib/rbac";
import { useI18n } from "@/lib/i18n";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, loading, user } = useAuth();
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  const isPublic = pathname === "/" || pathname === "/login" || pathname === "/forgot-password";

  useEffect(() => {
    if (!isPublic && !loading && !isAuthenticated) router.push("/login");
  }, [isPublic, isAuthenticated, loading, router]);

  if (isPublic) return <>{children}</>;

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="neu-raised flex flex-col items-center gap-4 rounded-3xl px-10 py-8 text-center">
          <div className="neu-accent flex size-12 items-center justify-center rounded-2xl">
            <Layers className="size-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-heading text-lg font-semibold text-foreground">Opening Strata</p>
            <p className="mt-1 text-xs text-muted-foreground">Preparing the workspace…</p>
          </div>
          <div className="h-0.5 w-32 overflow-hidden rounded-full bg-muted">
            <div className="shimmer h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header onOpenMobileNav={() => setMobileOpen(true)} />
        <main className="relative flex-1 overflow-y-auto scroll-smooth p-4 sm:p-6 xl:p-8">
          <div className="mx-auto w-full max-w-[1560px] pb-12">
            {canAccessRoute(user?.role?.name, pathname) ? (
              children
            ) : (
              <div className="neu-raised mx-auto mt-12 max-w-md rounded-2xl p-8 text-center">
                <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-destructive" />
                <h2 className="text-xl font-semibold">{t("nav.accessRestricted")}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("nav.accessRestrictedBody")} ({user?.role?.name || "—"})
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
      <CommandPalette />
    </div>
  );
}
