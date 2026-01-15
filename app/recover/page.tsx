/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

export default function RecoverPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email || !newPassword) {
      setMessage("Compila tutti i campi!");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: newPassword,
          // Non inviamo più il secret
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Errore sconosciuto");

      alert("Password aggiornata con successo! Ora puoi accedere.");
      router.push("/login");
    } catch (err: any) {
      setMessage("Errore: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black p-4 text-black dark:text-white transition-colors duration-300">
      <div className="bg-white dark:bg-zinc-900 p-8 rounded-xl shadow-lg max-w-sm w-full space-y-5 relative border border-gray-100 dark:border-zinc-800">
        {/* Toggle Theme */}
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 dark:text-red-500">
            Recupero Password
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Inserisci la tua email e la nuova password.
          </p>
        </div>

        {message && (
          <div
            className={`p-3 rounded text-sm font-medium ${
              message.includes("Errore")
                ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                : "bg-green-100 text-green-700"
            }`}
          >
            {message}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase">
              La tua Email
            </label>
            <input
              type="email"
              placeholder="nome@esempio.com"
              className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:ring-2 focus:ring-red-500 outline-none transition"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase">
              Nuova Password
            </label>
            <input
              type="password"
              placeholder="Minimo 6 caratteri"
              className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 focus:ring-2 focus:ring-red-500 outline-none transition"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
        </div>

        <button
          onClick={handleReset}
          disabled={loading}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-bold shadow-md hover:shadow-lg transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
        >
          {loading ? "Salvataggio in corso..." : "Resetta Password 🔄"}
        </button>

        <div className="text-center mt-4">
          <Link
            href="/login"
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white hover:underline transition-colors"
          >
            ← Torna al Login
          </Link>
        </div>
      </div>
    </div>
  );
}
