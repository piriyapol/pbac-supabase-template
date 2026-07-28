"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ShieldCheck, Key, Smartphone, Trash2 } from "lucide-react";
import Image from "next/image";
import { startRegistration } from '@simplewebauthn/browser';

export default function SecurityPage() {
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [passkeys, setPasskeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // MFA Setup State
  const [setupData, setSetupData] = useState<{qrCodeUrl: string} | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [mfaRes, pkRes] = await Promise.all([
        fetch("/api/auth/mfa/status"),
        fetch("/api/auth/passkey/list")
      ]);
      const mfaData = await mfaRes.json();
      const pkData = await pkRes.json();
      
      setMfaEnabled(mfaData.mfaEnabled || false);
      setPasskeys(pkData.passkeys || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSetupMFA = async () => {
    setError("");
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/mfa/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to setup MFA");
      setSetupData(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleEnableMFA = async () => {
    if (!mfaCode) return;
    setError("");
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/mfa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to verify code");
      setMfaEnabled(true);
      setSetupData(null);
      setMfaCode("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleDisableMFA = async () => {
    setError("");
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/mfa/disable", { method: "POST" });
      if (!res.ok) throw new Error("Failed to disable MFA");
      setMfaEnabled(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleRegisterPasskey = async () => {
    setError("");
    try {
      // 1. Get options
      const optRes = await fetch("/api/auth/passkey/generate-registration-options");
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options.error || "Failed to get options");

      // 2. Start browser registration
      let attResp;
      try {
        attResp = await startRegistration(options);
      } catch (err: any) {
        if (err.name === 'NotAllowedError') {
           return; // User cancelled
        }
        throw err;
      }

      // 3. Verify on server
      const verRes = await fetch("/api/auth/passkey/verify-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(attResp),
      });
      const verData = await verRes.json();
      
      if (!verRes.ok || !verData.verified) {
        throw new Error(verData.error || "Failed to verify passkey");
      }

      // Refresh list
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeletePasskey = async (id: string) => {
    try {
      await fetch(`/api/auth/passkey/${id}`, { method: "DELETE" });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-slate-500" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Security Settings</h1>
        <p className="text-slate-500 mt-2">Manage your account security, two-factor authentication, and passkeys.</p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm border border-red-100 flex items-center">
          {error}
        </div>
      )}

      {/* MFA Section */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-100">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <div className={`p-3 rounded-xl ${mfaEnabled ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-500'}`}>
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Authenticator App</h2>
                <p className="text-sm text-slate-500 mt-1">Use an authenticator app (like Google Authenticator or Authy) to generate one-time codes.</p>
              </div>
            </div>
            <div>
              {mfaEnabled ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-teal-100 text-teal-800">
                  Enabled
                </span>
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-slate-100 text-slate-800">
                  Disabled
                </span>
              )}
            </div>
          </div>
        </div>
        
        <div className="p-6 sm:p-8 bg-slate-50/50">
          {mfaEnabled ? (
             <Button variant="destructive" onClick={handleDisableMFA} disabled={verifying}>
               Disable Authenticator
             </Button>
          ) : setupData ? (
             <div className="space-y-6 max-w-sm">
               <p className="text-sm text-slate-700 font-medium">1. Scan this QR code with your authenticator app</p>
               <div className="bg-white p-4 rounded-xl border border-slate-200 inline-block shadow-sm">
                 <Image src={setupData.qrCodeUrl} alt="QR Code" width={200} height={200} />
               </div>
               
               <div className="space-y-3">
                 <label className="text-sm text-slate-700 font-medium">2. Enter the 6-digit code</label>
                 <Input 
                   type="text" 
                   maxLength={6}
                   placeholder="000000"
                   value={mfaCode}
                   onChange={(e) => setMfaCode(e.target.value)}
                   className="text-lg tracking-widest"
                 />
                 <div className="flex space-x-3 pt-2">
                   <Button onClick={handleEnableMFA} disabled={verifying || mfaCode.length !== 6}>
                     {verifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                     Verify & Enable
                   </Button>
                   <Button variant="outline" onClick={() => setSetupData(null)}>Cancel</Button>
                 </div>
               </div>
             </div>
          ) : (
             <Button onClick={handleSetupMFA} disabled={verifying}>
               Set up Authenticator
             </Button>
          )}
        </div>
      </section>

      {/* Passkeys Section */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
              <Key className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Passkeys</h2>
              <p className="text-sm text-slate-500 mt-1">Sign in safely without a password using Touch ID, Face ID, or your device PIN.</p>
            </div>
          </div>
          <Button onClick={handleRegisterPasskey}>
            Add Passkey
          </Button>
        </div>
        
        {passkeys.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {passkeys.map(pk => (
              <div key={pk.credential_id} className="p-6 sm:p-8 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900 capitalize">
                    {pk.device_type === 'singleDevice' ? 'Device-bound Passkey' : 'Synced Passkey'}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    Added {new Date(pk.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-red-600" onClick={() => handleDeletePasskey(pk.credential_id)}>
                  <Trash2 className="w-5 h-5" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 sm:p-8 text-center text-slate-500 bg-slate-50/50">
            You haven't added any passkeys yet.
          </div>
        )}
      </section>
    </div>
  );
}
