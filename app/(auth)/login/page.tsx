"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, Mail, Loader2, LogIn, Key, Smartphone } from "lucide-react";
import { startAuthentication } from '@simplewebauthn/browser';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<'default' | 'mfa'>('default');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to login");
      }

      if (data.requires_mfa) {
        setStep('mfa');
        return;
      }

      // Redirect to dashboard
      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Invalid code");
      }

      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const handlePasskeyLogin = async () => {
    if (!email) {
      setError("Please enter your email to use passkeys");
      return;
    }
    setError("");
    setPasskeyLoading(true);

    try {
      // 1. Get options
      const optRes = await fetch("/api/auth/passkey/generate-authentication-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const options = await optRes.json();
      
      if (!optRes.ok) throw new Error(options.error || "Failed to start passkey login");

      // 2. Start browser authentication
      let authResp;
      try {
        authResp = await startAuthentication(options);
      } catch (err: any) {
        if (err.name === 'NotAllowedError') return; // User cancelled
        throw err;
      }

      // 3. Verify on server
      const verRes = await fetch("/api/auth/passkey/verify-authentication", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, response: authResp }),
      });
      const verData = await verRes.json();
      
      if (!verRes.ok) throw new Error(verData.error || "Failed to verify passkey");

      // Success
      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPasskeyLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-teal-500/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[40%] h-[50%] bg-amber-400/20 blur-[120px] rounded-full pointer-events-none" />

      <div className="w-full max-w-6xl mx-auto flex items-center justify-center p-4 z-10 relative">
        <div className="w-full flex bg-white shadow-2xl rounded-3xl overflow-hidden min-h-[600px] border border-gray-100">
          
          <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-teal-950 to-slate-900 p-12 flex-col justify-between relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.14),transparent_40%),linear-gradient(135deg,rgba(20,184,166,0.18),transparent_55%),linear-gradient(315deg,rgba(245,158,11,0.14),transparent_45%)]"></div>
            <div className="relative z-10">
               <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center font-bold text-teal-900 text-3xl shadow-lg mb-8">
                 T
               </div>
               <h1 className="text-4xl font-bold text-white mb-6 leading-tight">
                 PBAC Template <br/>
                 <span className="text-teal-200 font-light text-3xl">Core Security Starter</span>
               </h1>
               <p className="text-slate-300 text-lg max-w-md leading-relaxed">
                 Start from authentication, permissions, and audit logging before layering in product-specific modules.
               </p>
            </div>
          </div>

          <div className="w-full lg:w-1/2 p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-white relative">
            <div className="max-w-md w-full mx-auto space-y-8">
              
              {step === 'default' ? (
                <>
                  <div className="text-center lg:text-left">
                    <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Welcome back</h2>
                    <p className="text-slate-500">Sign in to your account to continue</p>
                  </div>

                  <form onSubmit={handleLogin} className="space-y-6">
                    {error && (
                      <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm border border-red-100 flex items-center">
                        <div className="mr-2 h-4 w-4 rounded-full bg-red-600 flex items-center justify-center text-white text-[10px] font-bold">!</div>
                        {error}
                      </div>
                    )}
                    
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Email Address</label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                          <Input
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e: any) => setEmail(e.target.value)}
                            className="pl-10 py-6 bg-slate-50 border-slate-200 focus-visible:ring-indigo-500 rounded-xl text-base"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-semibold text-slate-700">Password</label>
                          <Link href="/forgot-password" className="text-sm font-medium text-indigo-600 hover:text-indigo-500 hover:underline">
                            Forgot password?
                          </Link>
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                          <Input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e: any) => setPassword(e.target.value)}
                            className="pl-10 py-6 bg-slate-50 border-slate-200 focus-visible:ring-indigo-500 rounded-xl text-base"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <Button 
                      type="submit" 
                      disabled={loading || passkeyLoading}
                      className="w-full py-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-lg transition-all shadow-md hover:shadow-lg active:scale-[0.98]"
                    >
                      {loading ? (
                        <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Signing in...</>
                      ) : (
                        <><LogIn className="mr-2 h-5 w-5" /> Sign In</>
                      )}
                    </Button>
                  </form>
                  
                  <div className="relative my-8">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-2 bg-white text-slate-500 font-medium">Or continue with</span>
                    </div>
                  </div>
                  
                  <Button 
                    type="button" 
                    onClick={handlePasskeyLogin}
                    disabled={loading || passkeyLoading}
                    variant="outline"
                    className="w-full py-6 rounded-xl border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-lg transition-all"
                  >
                    {passkeyLoading ? (
                      <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Starting...</>
                    ) : (
                      <><Key className="mr-2 h-5 w-5 text-indigo-600" /> Passkey</>
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <div className="text-center lg:text-left">
                    <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mb-6 lg:mx-0 mx-auto">
                      <Smartphone className="w-6 h-6 text-teal-600" />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Two-Factor Auth</h2>
                    <p className="text-slate-500">Enter the 6-digit code from your authenticator app.</p>
                  </div>

                  <form onSubmit={handleMfaVerify} className="space-y-6">
                    {error && (
                      <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm border border-red-100 flex items-center">
                        <div className="mr-2 h-4 w-4 rounded-full bg-red-600 flex items-center justify-center text-white text-[10px] font-bold">!</div>
                        {error}
                      </div>
                    )}
                    
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Authentication Code</label>
                      <Input
                        type="text"
                        placeholder="000000"
                        maxLength={6}
                        value={mfaCode}
                        onChange={(e: any) => setMfaCode(e.target.value)}
                        className="py-6 bg-slate-50 border-slate-200 focus-visible:ring-indigo-500 rounded-xl text-center text-2xl tracking-[0.5em] font-mono"
                        required
                        autoFocus
                      />
                    </div>

                    <div className="flex space-x-3 pt-2">
                      <Button 
                        type="submit" 
                        disabled={loading || mfaCode.length !== 6}
                        className="flex-1 py-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-lg transition-all shadow-md active:scale-[0.98]"
                      >
                        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Verify'}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline"
                        onClick={() => { setStep('default'); setMfaCode(''); setError(''); }}
                        className="py-6 rounded-xl font-semibold text-lg"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
