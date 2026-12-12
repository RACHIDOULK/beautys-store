"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import type { User as SupabaseUser } from "@supabase/supabase-js";

export default function UserNav({
  layout = "stacked",
}: {
  layout?: "stacked" | "inline";
}) {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const router = useRouter();
  const inline = layout === "inline";

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (user) {
    return (
      <div className={inline ? "flex items-center gap-3" : "flex items-center gap-4"}>
        <Link
          href="/account"
          className={
            inline
              ? "inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-[#1F1F1F] transition-colors hover:text-[#9D2E6B]"
              : "flex flex-col items-center gap-1 text-xs font-medium text-pink-600"
          }
        >
          <User className={inline ? "h-[22px] w-[22px] shrink-0" : "h-5 w-5 shrink-0"} />
          <span className={inline ? "hidden sm:inline" : undefined}>Mon Compte</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Déconnexion"
          className={
            inline
              ? "inline-flex items-center text-gray-500 transition hover:text-red-500"
              : "flex flex-col items-center gap-1 text-xs text-gray-500 transition hover:text-red-500"
          }
        >
          <LogOut className={inline ? "h-[22px] w-[22px] shrink-0" : "h-5 w-5 shrink-0"} />
          {!inline && <span>Déconnexion</span>}
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className={
        inline
          ? "inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-[#1F1F1F] transition-colors hover:text-[#9D2E6B]"
          : "flex flex-col items-center gap-1 text-xs text-gray-600 transition hover:text-pink-600"
      }
    >
      <User className={inline ? "h-[22px] w-[22px] shrink-0" : "h-5 w-5 shrink-0"} />
      <span className={inline ? "hidden sm:inline" : undefined}>
        {inline ? "Se connecter" : "Compte"}
      </span>
    </Link>
  );
}
