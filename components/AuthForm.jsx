"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Target } from "lucide-react";

export function AuthForm({ mode }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error || "Something went wrong.");
      return;
    }
    router.push("/");
  }

  const isRegister = mode === "register";

  return (
    <main className="grid min-h-screen place-items-center bg-mist px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-lg border border-line bg-white p-6 shadow-soft">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-lg bg-teal text-white">
            <Target size={22} />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Study</h1>
            <p className="text-sm text-slate-500">{isRegister ? "Create your study account" : "Welcome back"}</p>
          </div>
        </div>
        {isRegister ? (
          <label className="mb-4 block text-sm font-medium">
            Name
            <input name="name" className="mt-1 w-full rounded-lg border border-line px-3 py-2" placeholder="Student" />
          </label>
        ) : null}
        <label className="mb-4 block text-sm font-medium">
          Email
          <input name="email" type="email" required className="mt-1 w-full rounded-lg border border-line px-3 py-2" placeholder="you@example.com" />
        </label>
        <label className="mb-4 block text-sm font-medium">
          Password
          <input name="password" type="password" required minLength={6} className="mt-1 w-full rounded-lg border border-line px-3 py-2" placeholder="At least 6 characters" />
        </label>
        {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        <button disabled={loading} className="w-full rounded-lg bg-teal px-4 py-2.5 font-semibold text-white disabled:opacity-60">
          {loading ? "Working..." : isRegister ? "Create Account" : "Login"}
        </button>
        <p className="mt-4 text-center text-sm text-slate-500">
          {isRegister ? "Already registered?" : "New here?"}{" "}
          <Link className="font-semibold text-teal" href={isRegister ? "/login" : "/register"}>
            {isRegister ? "Login" : "Create an account"}
          </Link>
        </p>
      </form>
    </main>
  );
}
