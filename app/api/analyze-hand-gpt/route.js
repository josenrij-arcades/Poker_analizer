import { createClient } from "@supabase/supabase-js";

export async function POST(request) {
  try {
    const { imageBase64, mediaType } = await request.json();

    if (!imageBase64) {
      return Response.json({ error: "Falta la imagen" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "Falta configurar OPENAI_API_KEY en el servidor (.env.local)" },
        { status: 500 }
      );
    }

    // Validacion rapida: verificar que la imagen sea una mano de poker
    const validateRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_completion_tokens: 10,
        messages: [
          {
            role: "user",
            content: [
              { type: "image_url", image_url: { url: `data:${mediaType};base64,${imageBase64}` } },
              { type: "text", text: 'Does this image show a poker hand replay or screenshot from a poker app like GGPoker? Answer only "YES" or "NO".' },
            ],
          },
        ],
      }),
    });
    const validateData = await validateRes.json();
    // Fail open: si la validacion fallo (error de API), dejamos pasar para no bloquear usuarios legitimos
    if (!validateRes.ok || !validateData.choices) {
      console.log("VALIDACION fallo, dejando pasar");
    } else {
    const validateAnswer = validateData.choices?.[0]?.message?.content?.trim().toUpperCase() || "YES";
    if (!validateAnswer.includes("YES")) {
      return Response.json({
        error: "La imagen no parece ser una captura de una mano de poker. Por favor sube una captura de pantalla de GGPoker u otra sala.",
      }, { status: 422 });
    }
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

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-5.5",
        max_completion_tokens: 2000,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: `data:${mediaType};base64,${imageBase64}` } },
            ],
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return Response.json(
        { error: data?.error?.message || "Error llamando a la API de OpenAI" },
        { status: 500 }
      );
    }

    const rawText = data.choices?.[0]?.message?.content || "";

    function extractJson(text) {
      const cleaned = String(text || "").replace(/```json|```/g, "").trim();

      if (!cleaned) return null;

      try {
        return JSON.parse(cleaned);
      } catch (_) {
        const first = cleaned.indexOf("{");
        const last = cleaned.lastIndexOf("}");

        if (first !== -1 && last !== -1 && last > first) {
          const possibleJson = cleaned.slice(first, last + 1);
          return JSON.parse(possibleJson);
        }

        throw _;
      }
    }

    let parsed;
    try {
      parsed = extractJson(rawText);
      if (!parsed) throw new Error("Respuesta vacía de GPT");
    } catch (e) {
      console.error("Respuesta GPT no parseable:", rawText);
      return Response.json(
        {
          error: "No se pudo interpretar la respuesta de GPT",
          raw: rawText?.slice?.(0, 1200) || null
        },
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
