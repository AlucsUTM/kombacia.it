/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { DayPicker } from "react-day-picker";
import { format, parseISO, isSameDay } from "date-fns";
import { it } from "date-fns/locale";
import "react-day-picker/dist/style.css";
import ThemeToggle from "@/components/ThemeToggle"; // <--- IMPORT

export default function EventPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id ? String(params.id) : null;

  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [selectedDays, setSelectedDays] = useState<Date[]>([]);
  const [rejectedDays, setRejectedDays] = useState<Date[]>([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [existingVotes, setExistingVotes] = useState<any[]>([]);
  const [isCopied, setIsCopied] = useState(false);
  const [currentVoteId, setCurrentVoteId] = useState<number | null>(null);

  useEffect(() => {
    async function init() {
      if (!id) return;

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        // MODIFICA QUI: Reindirizzamento intelligente
        // Se non sei loggato, vai al login portandoti dietro l'indirizzo attuale
        router.push(
          `/login?next=${encodeURIComponent(window.location.pathname)}`
        );
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      setCurrentUser({ ...user, profile });

      const { data: eventData } = await supabase
        .from("events")
        .select("*")
        .eq("id", id)
        .single();
      setEvent(eventData);

      fetchVotes(user.id);
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function fetchVotes(currentUserId: string) {
    if (!id) return;
    const { data: votesData } = await supabase
      .from("votes")
      .select("*")
      .eq("event_id", id);
    if (votesData) {
      setExistingVotes(votesData);
      const myVote = votesData.find((v) => v.user_id === currentUserId);
      if (myVote) {
        setHasVoted(true);
        setCurrentVoteId(myVote.id);
        setSelectedDays(
          myVote.selected_dates?.map((d: string) => parseISO(d)) || []
        );
        setRejectedDays(
          myVote.unavailable_dates?.map((d: string) => parseISO(d)) || []
        );
      }
    }
    setLoading(false);
  }

  const handleDayClick = (day: Date, modifiers: any) => {
    if (modifiers.disabled) return;
    const isSelected = selectedDays.some((d) => isSameDay(d, day));
    const isRejected = rejectedDays.some((d) => isSameDay(d, day));
    if (isSelected) {
      setSelectedDays((prev) => prev.filter((d) => !isSameDay(d, day)));
      setRejectedDays((prev) => [...prev, day]);
    } else if (isRejected) {
      setRejectedDays((prev) => prev.filter((d) => !isSameDay(d, day)));
    } else {
      setSelectedDays((prev) => [...prev, day]);
    }
  };

  const handleSubmit = async () => {
    const displayName =
      currentUser?.profile?.full_name ||
      currentUser?.profile?.username ||
      currentUser?.email;
    if (!displayName) return alert("Errore utente.");
    if (selectedDays.length === 0 && rejectedDays.length === 0)
      return alert("Seleziona almeno una data!");

    const payload = {
      event_id: id,
      user_id: currentUser.id,
      user_name: displayName,
      selected_dates: selectedDays,
      unavailable_dates: rejectedDays,
      priority_level: 1,
    };

    let error;
    if (currentVoteId) {
      const res = await supabase
        .from("votes")
        .update(payload)
        .eq("id", currentVoteId);
      error = res.error;
    } else {
      const res = await supabase.from("votes").insert(payload).select();
      if (res.error) error = res.error;
      else if (res.data && res.data[0]) setCurrentVoteId(res.data[0].id);
    }

    if (!error) {
      setHasVoted(true);
      fetchVotes(currentUser.id);
    } else {
      console.error(error);
      alert("Errore salvataggio.");
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const calculateRankings = () => {
    if (existingVotes.length === 0) return { perfect: [], others: [] };
    const counts: Record<string, number> = {};
    existingVotes.forEach((vote) => {
      if (Array.isArray(vote.selected_dates)) {
        vote.selected_dates.forEach((dateStr: string) => {
          counts[dateStr] = (counts[dateStr] || 0) + 1;
        });
      }
    });
    const sortedDates = Object.entries(counts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => b.count - a.count);
    const totalVoters = existingVotes.length;
    const perfect = sortedDates.filter((d) => d.count === totalVoters);
    const others = sortedDates.filter((d) => d.count < totalVoters);
    return { perfect, others };
  };
  const rankings = calculateRankings();

  if (loading)
    return (
      <div className="p-10 text-center text-xl dark:text-white">
        ⏳ Caricamento...
      </div>
    );
  if (!event)
    return (
      <div className="p-10 text-center text-red-600">Evento non trovato</div>
    );

  let start, end;
  try {
    start = parseISO(event.dates_range.start);
    end = parseISO(event.dates_range.end);
  } catch (e) {
    start = new Date();
    end = new Date();
  }

  const welcomeName =
    currentUser?.profile?.full_name ||
    currentUser?.profile?.username ||
    currentUser?.email;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black text-black dark:text-white transition-colors duration-300">
      <div className="max-w-6xl mx-auto p-6 grid md:grid-cols-2 gap-10">
        {/* HEADER */}
        <div className="md:col-span-2 flex flex-col md:flex-row justify-between items-center bg-white dark:bg-zinc-900 p-6 rounded-xl border border-gray-100 dark:border-zinc-800 gap-4 shadow-sm">
          <div>
            <h1 className="text-3xl font-extrabold text-blue-900 dark:text-blue-400">
              {event.title}
            </h1>
            <p className="text-blue-600 dark:text-blue-300">
              Ciao, <b>{welcomeName}</b> 👋
            </p>
          </div>

          <div className="flex gap-3 items-center">
            {/* TOGGLE */}
            <ThemeToggle />

            <Link href="/dashboard">
              <button className="px-4 py-2 rounded-lg font-bold bg-white dark:bg-zinc-800 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-all flex items-center gap-2">
                🏠 Dashboard
              </button>
            </Link>

            <button
              onClick={copyLink}
              className={`px-4 py-2 rounded-lg font-bold transition-all border ${
                isCopied
                  ? "bg-green-500 text-white border-green-600"
                  : "bg-blue-600 text-white border-blue-700 hover:bg-blue-700"
              }`}
            >
              {isCopied ? "Copiato! ✅" : "Copia Link 🔗"}
            </button>
          </div>
        </div>

        {/* CARD VOTO */}
        <div className="bg-white dark:bg-zinc-900 p-8 rounded-2xl shadow-xl border border-gray-100 dark:border-zinc-800 h-fit">
          <div className="space-y-6">
            <h3 className="font-bold text-gray-700 dark:text-gray-200">
              {hasVoted
                ? "Modifica la tua disponibilità"
                : "Partecipa all'evento"}
            </h3>

            <div className="flex gap-4 text-sm justify-center text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-1">
                <div className="w-4 h-4 bg-blue-100 dark:bg-blue-900 border-2 border-blue-500 dark:border-blue-700 rounded text-center leading-3"></div>{" "}
                Sì
              </div>
              <div className="flex items-center gap-1">
                <div className="w-4 h-4 bg-red-100 dark:bg-red-900 border-2 border-red-500 dark:border-red-700 rounded text-center leading-3"></div>{" "}
                No
              </div>
            </div>

            {/* CALENDARIO */}
            <div className="flex justify-center border dark:border-zinc-700 p-4 rounded-xl bg-gray-50 dark:bg-zinc-800 select-none shadow-inner">
              <DayPicker
                onDayClick={handleDayClick}
                defaultMonth={start}
                fromDate={start}
                toDate={end}
                disabled={[{ before: start }, { after: end }]}
                modifiers={{ selected: selectedDays, rejected: rejectedDays }}
                modifiersClassNames={{
                  selected:
                    "!bg-blue-100 dark:!bg-blue-700 !text-blue-900 dark:!text-white !border-blue-500 font-bold",
                  rejected:
                    "!bg-red-100 dark:!bg-red-900/50 !text-red-900 dark:!text-red-200 line-through !border-red-500 opacity-80",
                }}
              />
            </div>

            <button
              onClick={handleSubmit}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-xl font-bold shadow-lg transition-transform active:scale-95"
            >
              {hasVoted ? "Aggiorna Risposta 🔄" : "Conferma Presenza ✨"}
            </button>
          </div>
        </div>

        {/* CARD RISULTATI */}
        <div className="bg-white dark:bg-zinc-900 p-8 rounded-2xl shadow-xl border border-gray-100 dark:border-zinc-800 h-fit">
          <div className="space-y-6">
            <div className="border-b dark:border-zinc-700 pb-6">
              <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">
                🏆 Migliori Date
              </h2>

              {rankings.perfect.length > 0 ? (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4 rounded-xl mb-4">
                  <h3 className="text-green-800 dark:text-green-400 font-bold flex items-center gap-2 mb-2">
                    🌟 Tutti Disponibili!
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {rankings.perfect.map((item, i) => (
                      <div
                        key={i}
                        className="bg-white dark:bg-zinc-800 px-3 py-2 rounded-lg border border-green-100 dark:border-zinc-600 font-bold text-green-700 dark:text-green-400 shadow-sm capitalize"
                      >
                        {format(parseISO(item.date), "EEEE d MMMM", {
                          locale: it,
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800 p-4 rounded-xl mb-4 text-center">
                  <p className="text-orange-800 dark:text-orange-400 font-medium text-sm">
                    ⚠️ Nessun giorno va bene per tutti.
                  </p>
                </div>
              )}

              {rankings.others.length > 0 && (
                <div className="space-y-2 mt-2">
                  {rankings.others.map((item, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                    >
                      <span className="font-medium text-gray-700 dark:text-gray-300 capitalize w-1/3">
                        {format(parseISO(item.date), "EEE d MMM", {
                          locale: it,
                        })}
                      </span>
                      <div className="flex-1 mx-3 h-2 bg-gray-100 dark:bg-zinc-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full"
                          style={{
                            width: `${
                              (item.count / existingVotes.length) * 100
                            }%`,
                          }}
                        ></div>
                      </div>
                      <span className="text-sm font-bold text-gray-600 dark:text-gray-400 w-12 text-right">
                        {item.count}/{existingVotes.length}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className="text-lg font-bold mb-4 text-gray-800 dark:text-gray-200 flex justify-between items-center">
                <span>Partecipanti</span>
                <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 text-xs py-1 px-3 rounded-full">
                  {existingVotes.length}
                </span>
              </h2>
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                {existingVotes.map((v, i) => {
                  const yesDates = Array.isArray(v.selected_dates)
                    ? v.selected_dates
                    : [];
                  const noDates = Array.isArray(v.unavailable_dates)
                    ? v.unavailable_dates
                    : [];
                  return (
                    <div
                      key={i}
                      className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg border border-gray-100 dark:border-zinc-700 text-sm"
                    >
                      <div className="font-bold text-gray-800 dark:text-gray-200 mb-2">
                        {v.user_name}
                      </div>
                      {yesDates.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-1">
                          <span className="text-green-600 dark:text-green-400 font-bold text-xs self-center mr-1">
                            OK:
                          </span>
                          {yesDates.map((d: string, idx: number) => (
                            <span
                              key={idx}
                              className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 px-1.5 rounded border border-green-200 dark:border-green-800"
                            >
                              {format(parseISO(d), "dd/MM")}
                            </span>
                          ))}
                        </div>
                      )}
                      {noDates.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          <span className="text-red-500 dark:text-red-400 font-bold text-xs self-center mr-1">
                            NO:
                          </span>
                          {noDates.map((d: string, idx: number) => (
                            <span
                              key={idx}
                              className="bg-red-50 dark:bg-red-900/40 text-red-800 dark:text-red-300 px-1.5 rounded border border-red-200 dark:border-red-800 decoration-line-through opacity-70"
                            >
                              {format(parseISO(d), "dd/MM")}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
