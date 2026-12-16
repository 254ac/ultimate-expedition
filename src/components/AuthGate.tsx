"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const publicPaths = ["/login", "/register"];

function WildlifeLoader() {
  return (
    <main className="wildlife-loader" role="status" aria-label="Loading Ultimate Expedition">
      <div className="safari-sky">
        <span className="loader-sun" />
        <span className="loader-cloud cloud-one" />
        <span className="loader-cloud cloud-two" />
        <div className="loader-hills" />
        <div className="loader-acacia acacia-one"><i /><b /></div>
        <div className="loader-acacia acacia-two"><i /><b /></div>
        <div className="wildlife-crossing" aria-hidden="true">
          <span className="wildlife-animal animal-elephant">🐘</span>
          <span className="wildlife-animal animal-zebra">🦓</span>
          <span className="wildlife-animal animal-giraffe">🦒</span>
        </div>
        <div className="loader-grass" />
      </div>
      <div className="loader-caption">
        <div className="loader-brand">ULTIMATE <span>EXPEDITION</span></div>
        <p>Preparing your next adventure</p>
        <div className="loader-progress"><span /></div>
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
        if (isPublic) { router.replace(profile?.role === "admin" ? "/admin" : "/"); return; }
      }
      setChecking(false);
    };
    setChecking(true);
    check();
    return () => { active = false; };
  }, [pathname, isPublic, router]);

  if (checking) return <WildlifeLoader />;
  return <>{children}</>;
}
