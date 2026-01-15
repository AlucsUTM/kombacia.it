/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, Suspense } from "react"; // <--- Aggiunto Suspense
import { supabase } from "@/lib/supabaseClient";
import { useRouter, useSearchParams } from "next/navigation"; // <--- Aggiunto useSearchParams
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

// Creiamo un componente interno che gestisce la logica del form e dei parametri
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams(); // <--- Leggiamo i parametri URL
  const nextUrl = searchParams.get("next"); // <--- Cerchiamo se c'è un "next"

  const [isSignUp, setIsSignUp] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleAuth = async () => {
    setLoading(true);
    setMessage("");

    try {
      if (isSignUp) {
        // --- REGISTRAZIONE ---
        if (!username) throw new Error("Inserisci un username");

        const { data: authData, error: authError } = await supabase.auth.signUp(
          {
            email,
            password,
          }
        );
        if (authError) throw authError;

        if (authData.user) {
          const { error: profileError } = await supabase
            .from("profiles")
            .insert({
              id: authData.user.id,
              username: username,
              full_name: fullName || username,
              email: email,
            });
          if (profileError) throw profileError;
        }
        // Nota: dopo la registrazione potresti voler mostrare un messaggio
        // o loggare direttamente l'utente se Supabase è configurato senza conferma email.
        // Se l'auto-confirm è attivo, il redirect funzionerà subito qui sotto.
      } else {
        // --- LOGIN ---
        let loginEmail = identifier.trim();

        if (!loginEmail.includes("@")) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("email")
            .eq("username", loginEmail)
            .single();

          if (!profile || !profile.email) {
            throw new Error("Username non trovato.");
          }
          loginEmail = profile.email;
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: loginEmail,
          password,
        });
        if (error) throw error;
      }

      // --- IL REDIRECT INTELLIGENTE ---
      router.refresh(); // Aggiorna lo stato di autenticazione dell'app
      if (nextUrl) {
        router.push(nextUrl); // Vai all'evento se c'era il link
      } else {
        router.push("/dashboard"); // Altrimenti vai alla dashboard standard
      }
    } catch (error: any) {
      setMessage("Errore: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 p-8 rounded-xl shadow-lg max-w-sm w-full relative border border-gray-100 dark:border-zinc-800">
      {/* Toggle Theme in alto a destra */}
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <h1 className="text-2xl font-bold text-center text-blue-900 dark:text-blue-400 mb-6">
        {isSignUp ? "Crea Account" : "Accedi"}
      </h1>

      {message && (
        <div
          className={`p-3 rounded text-sm mb-4 font-medium ${
            message.includes("Errore")
              ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
              : "bg-green-100 text-green-700"
          }`}
        >
          {message}
        </div>
      )}

      <div className="space-y-3">
        {isSignUp ? (
          <>
            <input
              type="text"
              placeholder="Username"
              className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 text-black dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />

            <input
              type="text"
              placeholder="Nome Completo"
              className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 text-black dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <input
              type="email"
              placeholder="Email"
              className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 text-black dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </>
        ) : (
          <input
            type="text"
            placeholder="Email o Username"
            className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 text-black dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
        )}

        <input
          type="password"
          placeholder="Password"
          className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 text-black dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={handleAuth}
          disabled={loading}
          className="w-full bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 text-white py-3 rounded font-bold mt-2 shadow-md transition transform active:scale-95 disabled:opacity-50"
        >
          {loading ? "Caricamento..." : isSignUp ? "Registrati" : "Accedi"}
        </button>
      </div>

      {!isSignUp && (
        <div className="text-center mt-3">
          <Link
            href="/recover"
            className="text-xs text-blue-500 dark:text-blue-400 hover:underline"
          >
            Password dimenticata?
          </Link>
        </div>
      )}

      <p
        className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6 cursor-pointer hover:underline hover:text-black dark:hover:text-white transition-colors"
        onClick={() => setIsSignUp(!isSignUp)}
      >
        {isSignUp
          ? "Hai già un account? Accedi"
          : "Non hai un account? Registrati"}
      </p>
    </div>
  );
}

// Componente Principale esportato
export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-black p-4 text-black dark:text-white transition-colors duration-300">
      {/* Suspense è obbligatorio quando si usa useSearchParams in Next.js App Router */}
      <Suspense
        fallback={<div className="text-center">Caricamento login...</div>}
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
