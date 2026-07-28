"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeyRound, Loader2 } from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, new_password: newPassword }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Could not reset password");
    } else {
      setMessage("Password reset complete. Existing sessions were revoked; sign in with the new password.");
      setNewPassword("");
      setConfirmPassword("");
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#15130F] p-6 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-xl items-center">
        <form onSubmit={submit} className="w-full rounded-[2rem] border border-white/10 bg-white/10 p-8 shadow-2xl backdrop-blur">
          <p className="text-xs font-black uppercase tracking-[0.24em] text-amber-200">Credential Recovery</p>
          <h1 className="mt-3 text-3xl font-black">Set a new password</h1>
          <p className="mt-2 text-sm leading-6 text-stone-300">
            Choose a new password. After reset, all existing sessions for this account are revoked.
          </p>

          {!token && <div className="mt-5 rounded-xl border border-red-300/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">Reset token is missing.</div>}

          <div className="mt-6 space-y-4">
            <div className="relative">
              <KeyRound className="absolute left-3 top-3 h-5 w-5 text-stone-400" />
              <Input type="password" placeholder="New password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="border-white/10 bg-white/90 py-6 pl-10 text-stone-950" required />
            </div>
            <div className="relative">
              <KeyRound className="absolute left-3 top-3 h-5 w-5 text-stone-400" />
              <Input type="password" placeholder="Confirm new password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="border-white/10 bg-white/90 py-6 pl-10 text-stone-950" required />
            </div>
          </div>

          {error && <div className="mt-4 rounded-xl border border-red-300/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">{error}</div>}
          {message && <div className="mt-4 rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{message}</div>}

          <Button disabled={loading || !token} className="mt-6 w-full bg-amber-300 py-6 text-stone-950 hover:bg-amber-200">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Reset password
          </Button>

          <Link href="/login" className="mt-5 block text-center text-sm font-semibold text-stone-300 hover:text-white">
            Back to sign in
          </Link>
        </form>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#15130F]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
