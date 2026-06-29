import { createClient } from "@supabase/supabase-js";

export async function POST(request) {
  try {
    const { imageBase64, mediaType } = await request.json();

    if (!imageBase64) {
      return Response.json({ error: "Falta la imagen" }, { status: 400 });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "Falta configurar ANTHROPIC_API_KEY en el servidor (.env.local)" },
        { status: 500 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
    const { data: articles } = await supabase
      .from("theory_articles")
      .select("slug, title, category");

    const listaLecciones = (articles || [])
      .map((a) => `- slug: "${a.slug}" | titulo: "${a.title}" | categoria: ${a.category}`)
      .join("\n");

    const prompt = `Eres un coach de poker analizando una captura de pantalla de GGPoker (replay de mano).

Contexto del formato: el heroe (dueno de la cuenta) aparece resaltado, normalmente abajo al centro de la mesa. Abajo hay un panel con columnas por calle (Pre-Flop, Flop, Turn, River) donde cada jugador tiene nombre + posicion (UTG, MP, CO, BTN, SB, BB, etc) + accion. Acciones en español: "No ir"=fold, "Igualar"=call, "Subir"=raise, "Apostar"=bet, "Pasar"=check.

Da tu mejor lectura de la mano y una retroalimentacion GTO calle por calle. Si algun dato (como la posicion exacta del heroe) no es claro, pon null en ese campo sin explicar el proceso - simplemente responde con tu mejor estimacion o null, sin narrar metodos ni pasos.

Lecciones disponibles (recomienda la mas relevante por su slug exacto, o null si ninguna aplica):
${listaLecciones || "(no hay lecciones registradas)"}

Responde SOLO con un objeto JSON, sin texto adicional, sin backticks de markdown:

{
  "stake": "stake/blinds o formato del torneo si es visible, o null",
  "position": "posicion del heroe si es clara, o null",
  "result": "resultado numerico en BB (positivo si gano, negativo si perdio), o null",
  "hero_cards": "las dos cartas del heroe si son visibles, ej. AhKs, o null",
  "summary_text": "descripcion breve y directa de la mano: posicion (o 'no determinada'), acciones clave, board, resultado. 2-4 lineas, sin explicar metodologia.",
  "gto": {
    "preflop": { "score": 7, "comment": "comentario breve" },
    "flop": { "score": 6, "comment": "o null si no aplica" },
    "turn": { "score": null, "comment": "o null si no aplica" },
    "river": { "score": null, "comment": "o null si no aplica" },
    "overall_comment": "resumen general de 1-2 lineas",
    "recommended_lesson_slug": "slug exacto de la lista, o null"
  }
}

Scores del 1 (mala jugada) al 10 (optima). Si el heroe no estaba en la mano para una calle, score null.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 800,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
              { type: "text", text: prompt },
            ],
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return Response.json(
        { error: data?.error?.message || "Error llamando a la API de Anthropic" },
        { status: 500 }
      );
    }

    const textBlock = data.content?.find((b) => b.type === "text");
    const rawText = textBlock?.text || "{}";
    const cleaned = rawText.replace(/```json|```/g, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      return Response.json(
        { error: "No se pudo interpretar la respuesta de la IA", raw: rawText },
        { status: 500 }
      );
    }

    const slugRecomendado = parsed?.gto?.recommended_lesson_slug;
    const leccion = (articles || []).find((a) => a.slug === slugRecomendado);
    if (parsed?.gto) {
      parsed.gto.recommended_lesson_title = leccion?.title || null;
    }

    return Response.json(parsed);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
