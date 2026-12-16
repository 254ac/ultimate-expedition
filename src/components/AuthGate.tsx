"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const publicPaths = ["/login", "/register"];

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
      if (!user && !isPublic) {
        router.replace("/login");
        return;
      }
      if (user && isPublic) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
        router.replace(profile?.role === "admin" ? "/admin" : "/");
        return;
      }
      setChecking(false);
    };
    setChecking(true);
    check();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      check();
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [pathname, isPublic, router]);

  if (checking) {
    return <main className="auth-loading"><div className="auth-loading-mark">UE</div><p>Preparing your expedition...</p></main>;
  }
  return <>{children}</>;
}
