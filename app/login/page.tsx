"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

function getPostLoginPath() {
  const nextPath = new URLSearchParams(window.location.search).get("next");
  if (!nextPath?.startsWith("/") || nextPath.startsWith("//")) {
    return "/account";
  }

  const target = new URL(nextPath, window.location.origin);
  if (target.origin !== window.location.origin) {
    return "/account";
  }

  return `${target.pathname}${target.search}${target.hash}`;
}

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setMessage(error.message);
        else router.push(getPostLoginPath());
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) setMessage(error.message);
        else setMessage("Compte créé avec succès ! Vous pouvez maintenant vous connecter.");
      }
    } catch {
      setMessage("Impossible de contacter le service d'authentification. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center pt-16 px-4">
      <Link href="/" className="mb-12 flex flex-col items-center group">
        <span className="font-[family-name:var(--font-el-messiri)] text-[#0c1f1c] text-4xl font-semibold tracking-wider leading-none">
          BEAUTYS
        </span>
        <span className="font-[family-name:var(--font-el-messiri)] text-[#0c1f1c] text-sm font-medium tracking-[0.4em] leading-none mt-1 ml-1">
          MOROCCO
        </span>
      </Link>

      <div className="max-w-md w-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">
          {isLogin ? "Se connecter" : "Créer un compte"}
        </h2>
        <p className="text-gray-500 text-sm text-center mb-8">
          {isLogin ? "Accédez à votre espace beauté." : "Rejoignez-nous pour une expérience unique."}
        </p>

        {message && (
          <div className={`p-3 rounded text-sm mb-6 text-center ${message.includes("succès") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-900 mb-2">Adresse e-mail</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:border-black transition"
              placeholder="vous@exemple.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-900 mb-2">Mot de passe</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              autoComplete={isLogin ? "current-password" : "new-password"}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:border-black transition"
              placeholder="••••••••"
            />
          </div>

          {isLogin && (
            <div className="flex justify-end">
              <Link href="/forgot-password" className="text-sm text-gray-500 underline hover:text-black transition">
                Mot de passe oublié ?
              </Link>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-black text-white font-bold py-3.5 rounded-md hover:bg-gray-800 transition disabled:opacity-50 mt-4"
          >
            {loading ? "Chargement..." : isLogin ? "Se connecter" : "S'inscrire"}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-gray-600">
          {isLogin ? "Nouveau chez Beautys ?" : "Vous avez déjà un compte ?"}
          <button 
            type="button"
            onClick={() => { setIsLogin(!isLogin); setMessage(""); }}
            className="ml-2 text-black font-bold hover:underline"
          >
            {isLogin ? "Créer un compte" : "Se connecter"}
          </button>
        </div>
      </div>
    </div>
  );
}