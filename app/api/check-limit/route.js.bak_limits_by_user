import { createClient } from "@supabase/supabase-js";

export async function POST(request) {
  try {
    const { userId, tipo } = await request.json();

    if (!userId || !tipo) {
      return Response.json({ error: "Faltan parámetros" }, { status: 400 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    const LIMITE = 10;

    const { data, error } = await supabase.rpc("check_and_increment_limit", {
      p_user_id: userId,
      p_tipo: tipo,
      p_limite: LIMITE,
    });

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return Response.json({
        permitido: false,
        mensaje: `Llegaste al límite de ${LIMITE} análisis de ${tipo === "hand" ? "manos" : "torneos"} por día. Vuelve mañana.`,
      });
    }

    return Response.json({ permitido: true });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
