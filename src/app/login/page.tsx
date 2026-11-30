"use client";

import React, { useState } from "react";
import { Lock, Loader2 } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Identifiants invalides.");
        setLoading(false);
        return;
      }

      window.location.href = "/";
    } catch {
      setError("Erreur de connexion. Réessaie.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f6f3eb] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-[2rem] border border-slate-200/80 shadow-lg p-7 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-end gap-1.5">
            <span className="font-logo text-3xl font-bold text-[#121316] leading-none">
              Alfred
            </span>
            <span className="h-2 w-2 rounded-full bg-[#f7b5d5] mb-1" />
          </div>
          <div className="h-9 w-9 rounded-2xl bg-[#121316] text-white flex items-center justify-center">
            <Lock className="h-4 w-4 text-[#f7b5d5]" />
          </div>
        </div>

        <div>
          <h1 className="text-lg font-extrabold text-slate-900 font-jakarta">
            Connexion privée
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Mémorisée 30 jours sur cet appareil (compatible Face ID).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="username" className="text-xs font-bold text-slate-700 block">
              Identifiant
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#faf8f2] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#121316]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="text-xs font-bold text-slate-700 block">
              Mot de passe
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#faf8f2] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#121316]"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-[#121316] hover:bg-[#121316]/90 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? "Connexion..." : "Se connecter"}</span>
          </button>
        </form>
      </div>
    </main>
  );
}
