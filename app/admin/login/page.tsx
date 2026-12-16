"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function getAdminRedirect(): string {
  const requested = new URLSearchParams(window.location.search).get("redirect");
  if (!requested || requested.startsWith("//")) return "/admin";

  try {
    const target = new URL(requested, window.location.origin);
    const isAdminPath =
      target.pathname === "/admin" || target.pathname.startsWith("/admin/");
    if (
      target.origin !== window.location.origin ||
      !isAdminPath ||
      target.pathname === "/admin/login"
    ) {
      return "/admin";
    }

    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/admin";
  }
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.session) {
        setErrorMessage("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
        return;
      }

      const sessionResponse = await fetch("/api/admin/session", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
        cache: "no-store",
      });

      if (!sessionResponse.ok) {
        await supabase.auth.signOut();
        setErrorMessage(
          sessionResponse.status === 403
            ? "هذا الحساب ليس لديه صلاحية الوصول إلى لوحة الإدارة."
            : "تعذر إنشاء جلسة الإدارة. حاول مرة أخرى.",
        );
        return;
      }

      router.replace(getAdminRedirect());
      router.refresh();
    } catch {
      setErrorMessage("تعذر إتمام تسجيل الدخول حالياً.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#F7F8FA] p-4 text-slate-900">
      <section className="w-full max-w-sm space-y-5 rounded-xl border border-slate-200/80 bg-white p-6">
        <header className="space-y-1 text-center">
          <h1 className="text-xl font-bold text-slate-900">Beautys.ma Admin</h1>
          <p className="text-xs text-slate-500">
            سجّل الدخول للوصول إلى لوحة التحكم
          </p>
        </header>

        <form onSubmit={handleLogin} className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1 block font-semibold text-slate-700"
            >
              البريد الإلكتروني
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@beautys.ma"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1 block font-semibold text-slate-700"
            >
              كلمة المرور
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full cursor-pointer rounded-lg bg-[#111827] text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? "جاري التحقق..." : "تسجيل الدخول"}
          </button>
        </form>

        <div className="pt-1 text-center">
          <Link href="/" className="text-xs text-slate-500 hover:text-slate-800">
            العودة إلى المتجر
          </Link>
        </div>
      </section>
    </main>
  );
}
