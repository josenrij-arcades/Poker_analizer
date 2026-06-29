import { createClient } from "@supabase/supabase-js";

export async function POST(request) {
  try {
    const stats = await request.json();

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "Falta ANTHROPIC_API_KEY" }, { status: 500 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
    const { data: articles } = await supabase
      .from("theory_articles")
      .select("slug, title, category");
    const listaLecciones = (articles || [])
      .map((a) => `- slug: "${a.slug}" | titulo: "${a.title}"`)
      .join("\n");

    const byPositionTexto = Object.entries(stats.byPosition || {})
      .map(([pos, v]) => `${pos}: ${v.total} aperturas, ${v.inRange} dentro de rango, ${v.outOfRange} fuera de rango`)
      .join("\n");

    const sampleTexto = (stats.sampleOutOfRangeOpens || [])
      .map((h) => `${h.position}: ${h.cards}`)
      .join(", ");

    const prompt = `Eres un coach de poker analizando las estadisticas reales de un jugador en un torneo (calculadas con codigo exacto sobre su hand history, no son estimaciones).

Estadisticas:
- Manos totales: ${stats.totalHands}
- VPIP: ${stats.vpipPct?.toFixed(1)}%
- PFR: ${stats.pfrPct?.toFixed(1)}%
- 3-bet: ${stats.threeBetPct !== null ? stats.threeBetPct.toFixed(1) + "%" : "sin oportunidades suficientes"} (sobre ${stats.threeBetOpportunities} oportunidades)
- C-bet en flop: ${stats.cbetPct !== null ? stats.cbetPct.toFixed(1) + "%" : "sin oportunidades suficientes"} (sobre ${stats.cbetOpportunities} oportunidades)
- Aperturas totales: ${stats.totalOpens}, dentro de rango aproximado: ${stats.opensInRangePct !== null ? stats.opensInRangePct.toFixed(1) + "%" : "N/A"}
- Desglose de aperturas por posicion:
${byPositionTexto || "(sin datos suficientes)"}
- Ejemplos de aperturas fuera de rango: ${sampleTexto || "(ninguna)"}

Lecciones disponibles en la plataforma (recomienda la mas relevante por su slug, o null si ninguna aplica):
${listaLecciones || "(no hay lecciones registradas)"}

Da retroalimentacion honesta y especifica basada SOLO en estos numeros reales (no inventes nada que no este en los datos). Identifica el leak mas importante a corregir. Compara contra referencias generales sanas para MTT (VPIP cerca de 20-25%, PFR cerca de 15-20%, 3-bet 7-9%, cbet 60-70%, son referencias amplias, no exactas).

Responde SOLO con un objeto JSON, sin texto adicional, sin backticks:

{
  "leak_principal": "1-2 lineas describiendo el leak mas importante detectado",
  "advice": "parrafo de 3-5 lineas con consejo especifico y accionable basado en los numeros",
  "recommended_lesson_slug": "slug exacto de la lista, o null"
}`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 700,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return Response.json({ error: data?.error?.message || "Error en la API" }, { status: 500 });
    }

    const textBlock = data.content?.find((b) => b.type === "text");
    const rawText = textBlock?.text || "{}";
    const cleaned = rawText.replace(/```json|```/g, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      return Response.json({ error: "No se pudo interpretar la respuesta", raw: rawText }, { status: 500 });
    }

    const leccion = (articles || []).find((a) => a.slug === parsed.recommended_lesson_slug);
    parsed.recommended_lesson_title = leccion?.title || null;

    return Response.json(parsed);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
