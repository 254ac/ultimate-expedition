"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const publicPaths = ["/login", "/register", "/reset-password"];

function BrandLoader() {
  return (
    <main className="brand-loader" role="status" aria-label="Loading Ultimate Expedition">
      <div className="brand-loader-wordmark">
        <span className="brand-word brand-ultimate">ultimate</span>
        <span className="brand-word brand-expedition">expedition</span>
        <span className="brand-loader-orbit" aria-hidden="true" />
      </div>
    </main>
  );
}

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const isPublic = publicPaths.includes(pathname);

  useEffect(() => {
    let active = true;
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user && !isPublic) { router.replace("/login"); return; }
      if (user) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
        if (!active) return;
        if (pathname.startsWith("/admin") && profile?.role !== "admin") { router.replace("/"); return; }
        if (isPublic && pathname !== "/reset-password") { router.replace(profile?.role === "admin" ? "/admin" : "/"); return; }
      }
      setChecking(false);
    };
    setChecking(true);
    check();
    return () => { active = false; };
  }, [pathname, isPublic, router]);

  if (checking) return <BrandLoader />;
  return <>{children}</>;
}
