"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Controlliamo se l'utente è loggato appena carica la pagina
    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setIsLoggedIn(!!session); // !! converte l'oggetto in true/false
      setLoading(false);
    };
    checkUser();
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-blue-900 via-blue-700 to-blue-500 p-6 text-white relative">
      {/* NAVBAR IN ALTO A DESTRA */}
      <nav className="absolute top-0 right-0 p-6 w-full flex justify-end">
        {!loading &&
          (isLoggedIn ? (
            <Link href="/dashboard">
              <button className="bg-white/20 backdrop-blur-md border border-white/40 text-white px-6 py-2 rounded-full font-bold hover:bg-white hover:text-blue-900 transition-all flex items-center gap-2">
                Vai alla Dashboard 📊
              </button>
            </Link>
          ) : (
            <Link href="/login">
              <button className="bg-white text-blue-900 px-6 py-2 rounded-full font-bold hover:bg-blue-50 transition-all flex items-center gap-2 shadow-lg">
                Accedi 🔐
              </button>
            </Link>
          ))}
      </nav>

      {/* CONTENUTO CENTRALE */}
      <div className="max-w-xl text-center space-y-8 animate-fade-in-up">
        {/* Logo / Icona */}
        <div className="text-8xl animate-bounce filter drop-shadow-lg">🗓️</div>

        {/* Titolo */}
        <h1 className="text-5xl font-extrabold tracking-tight drop-shadow-md">
          Organizza Cene <br />
          <span className="text-blue-200">Senza Stress</span>
        </h1>

        <p className="text-xl text-blue-100 leading-relaxed font-medium">
          Basta chat infinite su WhatsApp. Crea un evento, manda il link e trova
          subito la data perfetta per tutti.
        </p>

        {/* Bottone Azione Principale */}
        <div className="pt-8 flex flex-col items-center gap-4">
          <Link href="/create">
            <button className="bg-white text-blue-700 font-extrabold text-xl px-12 py-5 rounded-full shadow-2xl hover:bg-blue-50 hover:scale-105 transition-all transform duration-200 ring-4 ring-blue-500/30">
              Crea un nuovo evento 🚀
            </button>
          </Link>

          {/* Link secondario sotto il bottone */}
          {isLoggedIn && (
            <p className="text-sm text-blue-200 mt-2">
              Oppure gestisci i tuoi eventi dalla{" "}
              <Link href="/dashboard" className="underline hover:text-white">
                Dashboard
              </Link>
            </p>
          )}
        </div>

        {/* Footer */}
        <p className="text-sm text-blue-300 pt-10 font-light tracking-wide">
          Semplice. Veloce. Gratuito.
        </p>
      </div>
    </main>
  );
}
