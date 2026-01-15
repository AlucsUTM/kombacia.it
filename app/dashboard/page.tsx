/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import ThemeToggle from "@/components/ThemeToggle"; // <--- 1. Importiamo il bottone

export default function Dashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [myEvents, setMyEvents] = useState<any[]>([]);
  const [participations, setParticipations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getData() {
      // 1. Prendi Utente
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      // 2. Prendi Profilo
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      setProfile(profileData);

      // 3. Prendi Eventi CREATI da me
      const { data: created } = await supabase
        .from("events")
        .select("*")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false });
      if (created) setMyEvents(created);

      // 4. Prendi Eventi dove PARTECIPO
      const { data: votes } = await supabase
        .from("votes")
        .select("event_id, events(*)")
        .eq("user_id", user.id);

      // Pulizia duplicati
      const uniqueEvents = votes
        ? Array.from(
            new Set(votes.map((v: any) => JSON.stringify(v.events)))
          ).map((s: any) => JSON.parse(s))
        : [];
      setParticipations(uniqueEvents);

      setLoading(false);
    }
    getData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deleteEvent = async (eventId: string) => {
    if (!confirm("Sei sicuro di voler eliminare questo evento?")) return;

    const { error } = await supabase.from("events").delete().eq("id", eventId);
    if (!error) {
      setMyEvents(myEvents.filter((e) => e.id !== eventId));
    } else {
      alert("Errore eliminazione");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading)
    return (
      <div className="p-10 text-center text-black dark:text-white">
        Caricamento dashboard...
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black text-black dark:text-white p-6 transition-colors duration-300">
      <div className="max-w-5xl mx-auto">
        {/* HEADER DASHBOARD */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800 transition-colors gap-4">
          <div>
            <h1 className="text-2xl font-bold text-blue-900 dark:text-blue-400">
              Ciao, {profile?.full_name || profile?.username || "Utente"} 👋
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              @{profile?.username}
            </p>
          </div>

          <div className="flex gap-3 items-center">
            {/* 2. ECCOLO QUI: IL TOGGLE */}
            <ThemeToggle />

            <Link href="/create">
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors whitespace-nowrap">
                + Nuovo Evento
              </button>
            </Link>

            <button
              onClick={handleLogout}
              className="bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg font-bold hover:bg-red-200 dark:hover:bg-red-900/40 transition-colors"
            >
              Esci
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* COLONNA 1: EVENTI CREATI */}
          <div>
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-800 dark:text-gray-200">
              👑 Eventi Creati{" "}
              <span className="text-sm bg-gray-200 dark:bg-zinc-800 px-2 rounded-full">
                {myEvents.length}
              </span>
            </h2>
            <div className="space-y-3">
              {myEvents.length === 0 ? (
                <p className="text-gray-400 italic">Non hai creato eventi.</p>
              ) : (
                myEvents.map((event) => (
                  <div
                    key={event.id}
                    className="bg-white dark:bg-zinc-900 p-4 rounded-lg shadow-sm border border-gray-100 dark:border-zinc-800 flex justify-between items-center group transition-colors"
                  >
                    <Link
                      href={`/event/${event.id}`}
                      className="flex-1 hover:text-blue-600 dark:hover:text-blue-400 font-medium text-gray-700 dark:text-gray-200"
                    >
                      {event.title}
                      <span className="block text-xs text-gray-400 mt-1">
                        {format(parseISO(event.created_at), "dd MMM yyyy")}
                      </span>
                    </Link>
                    <button
                      onClick={() => deleteEvent(event.id)}
                      className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity px-2"
                      title="Elimina evento"
                    >
                      🗑️
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* COLONNA 2: PARTECIPAZIONI */}
          <div>
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-800 dark:text-gray-200">
              🙋‍♂️ Le tue Partecipazioni{" "}
              <span className="text-sm bg-gray-200 dark:bg-zinc-800 px-2 rounded-full">
                {participations.length}
              </span>
            </h2>
            <div className="space-y-3">
              {participations.length === 0 ? (
                <p className="text-gray-400 italic">
                  Non partecipi a nessun evento.
                </p>
              ) : (
                participations.map((event) => (
                  <Link key={event.id} href={`/event/${event.id}`}>
                    <div className="bg-white dark:bg-zinc-900 p-4 rounded-lg shadow-sm border border-gray-100 dark:border-zinc-800 hover:border-blue-300 dark:hover:border-blue-500 transition cursor-pointer">
                      <span className="font-medium text-gray-800 dark:text-gray-200">
                        {event.title}
                      </span>
                      <span className="block text-xs text-gray-400 mt-1">
                        Vai all'evento →
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
