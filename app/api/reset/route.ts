import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body; // NON chiediamo più il "secret"

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email e Password sono obbligatorie" },
        { status: 400 }
      );
    }

    // Inizializza Admin Client
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 1. TROVA L'ID UTENTE DALL'EMAIL
    const {
      data: { users },
      error: listError,
    } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) throw listError;

    const userToReset = users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    );

    if (!userToReset) {
      return NextResponse.json(
        { error: "Nessun utente trovato con questa email" },
        { status: 404 }
      );
    }

    // 2. AGGIORNA LA PASSWORD
    const { error: updateError } =
      await supabaseAdmin.auth.admin.updateUserById(userToReset.id, {
        password: password,
      });

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Errore server" },
      { status: 500 }
    );
  }
}
