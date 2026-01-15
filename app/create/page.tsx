"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { DayPicker, DateRange } from "react-day-picker";
import "react-day-picker/dist/style.css";
import { useRouter } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle"; // <--- IMPORT

export default function CreateEvent() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [range, setRange] = useState<DateRange | undefined>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) router.push("/login");
    };
    checkUser();
  }, [router]);

  const handleCreate = async () => {
    if (!title) return alert("Inserisci un titolo per l'evento");
    if (!range?.from || !range?.to)
      return alert("Seleziona le date di inizio e fine");

    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        alert("Sessione scaduta");
        router.push("/login");
        return;
      }

      const eventData = {
        title: title,
        dates_range: {
          start: range.from.toISOString(),
          end: range.to.toISOString(),
        },
        admin_email: user.email,
        created_by: user.id,
      };

      const { data, error } = await supabase
        .from("events")
        .insert([eventData])
        .select();
      if (error) throw error;
      if (data && data[0]) router.push(`/event/${data[0].id}`);
    } catch (error: any) {
      console.error("Errore:", error);
      alert("Errore creazione: " + error.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black flex items-center justify-center p-4 text-black dark:text-white transition-colors duration-300">
      <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-xl shadow-xl p-8 space-y-6 relative">
        {/* Toggle in alto a destra nella card */}
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>

        <h1 className="text-2xl font-bold text-center text-blue-900 dark:text-blue-400">
          Nuovo Evento 🎉
        </h1>

        <div>
          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
            Nome Evento
          </label>
          {/* Input style adattato per Dark Mode */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Es. Cena di Natale"
            className="w-full p-3 border border-gray-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition bg-white dark:bg-zinc-800 text-black dark:text-white placeholder-gray-400"
          />
        </div>

        <div className="flex justify-center border dark:border-zinc-700 p-4 rounded-lg bg-gray-50 dark:bg-zinc-800">
          <DayPicker
            mode="range"
            selected={range}
            onSelect={setRange}
            modifiersStyles={{
              selected: { backgroundColor: "#2563eb", color: "white" },
            }}
            // Per il dark mode del calendario qui, usiamo classi CSS globali o Tailwind
            className="dark:text-gray-200"
          />
        </div>

        <button
          onClick={handleCreate}
          disabled={loading}
          className="w-full bg-blue-600 text-white font-bold py-4 rounded-lg shadow-md hover:bg-blue-700 transition transform active:scale-95 disabled:opacity-50"
        >
          {loading ? "Creazione in corso..." : "Crea Evento 🚀"}
        </button>

        <button
          onClick={() => router.back()}
          className="w-full text-gray-500 dark:text-gray-400 text-sm hover:underline"
        >
          Annulla e torna indietro
        </button>
      </div>
    </div>
  );
}
