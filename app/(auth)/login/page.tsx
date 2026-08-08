"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CompanionMascot } from "@/components/CompanionMascot";
import { BiomeScene } from "@/components/BiomeScene";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.replace("/today");
    router.refresh();
  }

  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="clay-card animate-pop-in relative mb-6 flex min-h-[220px] flex-col items-center justify-end overflow-hidden">
          <BiomeScene species="corgi" />
          <div className="relative z-10 flex flex-col items-center pb-4">
            <CompanionMascot species="corgi" mood="excited" size={110} className="drop-shadow-lg" />
            <div className="mt-2 rounded-2xl bg-card/90 px-4 py-2 text-center backdrop-blur-sm">
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Sprout</h1>
              <p className="text-sm font-semibold text-muted-foreground">
                Feed your companion. Track your meals. Grow together.
              </p>
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="clay-card flex flex-col gap-4 p-6">
          <div className="flex flex-col gap-1">
            <label htmlFor="email" className="text-sm font-bold text-foreground">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="clay-input px-4 py-3 text-base text-foreground"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="password" className="text-sm font-bold text-foreground">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="clay-input px-4 py-3 text-base text-foreground"
            />
          </div>
          {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="clay-btn mt-2 bg-primary px-4 py-3 text-base font-bold text-primary-foreground disabled:opacity-50"
          >
            {loading ? "Waking up Sprout…" : "Visit Sprout 🐾"}
          </button>
        </form>
      </div>
    </div>
  );
}
