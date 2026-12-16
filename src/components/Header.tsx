"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe2, LogOut, Menu, Moon, Sun, UserRound, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function Header() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState("light");
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    const savedTheme = localStorage.getItem("ue-theme") || "light";
    const savedLanguage = localStorage.getItem("ue-language") || "en";
    setTheme(savedTheme);
    setLanguage(savedLanguage);
    document.documentElement.dataset.theme = savedTheme;
  }, []);

  function changeTheme(value: string) {
    setTheme(value);
    localStorage.setItem("ue-theme", value);
    document.documentElement.dataset.theme = value;
  }

  function changeLanguage(value: string) {
    setLanguage(value);
    localStorage.setItem("ue-language", value);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="container nav member-nav">
      <Link className="brand" href="/">ULTIMATE <span style={{ color: "#c79b43" }}>EXPEDITION</span></Link>
      <div className="member-menu-wrap">
        <button className="menu-toggle" type="button" aria-label={open ? "Close settings menu" : "Open settings menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}<span>Menu</span>
        </button>
        {open && <div className="settings-menu">
          <div className="settings-user"><UserRound size={18}/><div><strong>My account</strong><small>{email}</small></div></div>
          <Link className="settings-link" href="/profile" onClick={() => setOpen(false)}>My profile settings</Link>
          <div className="settings-control"><label htmlFor="ue-theme"><span>{theme === "dark" ? <Moon size={16}/> : <Sun size={16}/>} Theme settings</span></label><select id="ue-theme" value={theme} onChange={e => changeTheme(e.target.value)}><option value="light">Light</option><option value="dark">Dark</option></select></div>
          <div className="settings-control"><label htmlFor="ue-language"><span><Globe2 size={16}/> Language settings</span></label><select id="ue-language" value={language} onChange={e => changeLanguage(e.target.value)}><option value="en">English</option><option value="sw">Kiswahili</option></select></div>
          <button className="settings-logout" type="button" onClick={logout}><LogOut size={16}/> Log out</button>
        </div>}
      </div>
    </header>
  );
}
