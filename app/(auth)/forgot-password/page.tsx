"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Mail } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setResetUrl(null);
    setError("");

    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Could not start password recovery");
    } else {
      setMessage(data.message);
      setResetUrl(data.reset_url || null);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F1E8] p-6">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-xl items-center">
        <form onSubmit={submit} className="w-full rounded-[2rem] border border-stone-200 bg-white p-8 shadow-2xl">
          <p className="text-xs font-black uppercase tracking-[0.24em] text-teal-700">Account Recovery</p>
          <h1 className="mt-3 text-3xl font-black text-stone-950">Forgot password</h1>
          <p className="mt-2 text-sm leading-6 text-stone-500">
            Enter your account email. In production this should send a reset email; in local development the template shows the reset URL for testing.
          </p>

          <div className="mt-6 space-y-2">
            <label className="text-sm font-semibold text-stone-700">Email address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-stone-400" />
              <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="pl-10 py-6" required />
            </div>
          </div>

          {error && <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          {message && <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
          {resetUrl && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <div className="font-bold">Local development reset URL</div>
              <Link className="mt-2 block break-all font-mono text-xs underline" href={resetUrl}>{resetUrl}</Link>
            </div>
          )}

          <Button disabled={loading} className="mt-6 w-full bg-stone-950 py-6 text-white hover:bg-stone-800">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Send reset instructions
          </Button>

          <Link href="/login" className="mt-5 block text-center text-sm font-semibold text-stone-600 hover:text-stone-950">
            Back to sign in
          </Link>
        </form>
      </div>
    </div>
  );
}
