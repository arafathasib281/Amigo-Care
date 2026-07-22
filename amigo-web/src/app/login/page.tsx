"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Brand } from "@/components/Logo";
import { Button, Field, inputClass } from "@/components/ui";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<"STAFF" | "PATIENT">(
    params.get("role") === "patient" ? "PATIENT" : "STAFF"
  );
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }
      router.push(role === "STAFF" ? "/staff/dashboard" : "/patient/dashboard");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <Link href="/" className="mb-10 inline-block">
        <Brand />
      </Link>

      <div className="mb-7 inline-flex rounded-full bg-teal-50 p-1">
        <button
          type="button"
          onClick={() => setRole("STAFF")}
          className={`rounded-full px-4 py-2 text-sm font-medium transition ${
            role === "STAFF" ? "bg-white text-teal-700 shadow-card" : "text-teal-600/70"
          }`}
        >
          Hospital staff
        </button>
        <button
          type="button"
          onClick={() => setRole("PATIENT")}
          className={`rounded-full px-4 py-2 text-sm font-medium transition ${
            role === "PATIENT" ? "bg-white text-teal-700 shadow-card" : "text-teal-600/70"
          }`}
        >
          Patient
        </button>
      </div>

      <h1 className="font-display text-2xl font-semibold text-ink">
        {role === "STAFF" ? "Staff sign in" : "Patient sign in"}
      </h1>
      <p className="mt-1.5 text-sm text-slate-650">
        {role === "STAFF"
          ? "Manage patients, schedules, and Amigo's deliveries."
          : "Check your medicine schedule and delivery updates."}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <Field label={role === "STAFF" ? "Work email" : "Patient ID"}>
          <input
            className={inputClass}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={role === "STAFF" ? "staff@amigo.care" : "P-1001"}
            autoComplete="username"
            required
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-coral-400/10 px-3.5 py-2.5 text-sm text-coral-500">
            {error}
          </p>
        )}

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="mt-8 rounded-xl2 bg-teal-50/60 p-4 text-xs leading-relaxed text-teal-700">
        <p className="font-medium">Demo credentials</p>
        <p className="mt-1">Staff — staff@amigo.care / amigo123</p>
        <p>Patient — P-1001 / patient123</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-6 py-12">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
