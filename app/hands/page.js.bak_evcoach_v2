"use client";
export const dynamic = "force-dynamic";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { comprimirImagen } from "../../lib/imageCompress";

function ScoreBadge({ label, score, comment }) {
  let claseColor = "";
  if (score !== null && score !== undefined) {
    claseColor = score >= 7 ? "pos" : score <= 4 ? "neg" : "";
  }
  return (
    <div style={{ marginBottom: "0.75rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <span className="stat-label" style={{ minWidth: "70px" }}>{label}</span>
        <span className={`stat-value ${claseColor}`} style={{ fontSize: "1.1rem" }}>
          {score !== null && score !== undefined ? `${score}/10` : "—"}
        </span>
      </div>
      {comment && <p style={{ color: "var(--slate)", fontSize: "0.9rem", margin: "0.25rem 0 0" }}>{comment}</p>}
    </div>
  );
}

function GtoCard({ gto }) {
  if (!gto) return null;
  return (
    <div className="card">
      <h2>Análisis GTO</h2>
      <ScoreBadge label="Preflop" score={gto.preflop?.score} comment={gto.preflop?.comment} />
      <ScoreBadge label="Flop" score={gto.flop?.score} comment={gto.flop?.comment} />
      <ScoreBadge label="Turn" score={gto.turn?.score} comment={gto.turn?.comment} />
      <ScoreBadge label="River" score={gto.river?.score} comment={gto.river?.comment} />
      {gto.overall_comment && (
        <p style={{ marginTop: "1rem", borderTop: "1px solid var(--line)", paddingTop: "1rem" }}>
          {gto.overall_comment}
        </p>
      )}
      {gto.recommended_lesson_slug && gto.recommended_lesson_title && (
        <a href={`/teoria?slug=${gto.recommended_lesson_slug}`}>
          <button type="button" style={{ marginTop: "0.5rem" }}>
            Ver lección: {gto.recommended_lesson_title} →
          </button>
        </a>
      )}
    </div>
  );
}

export default function HandsPage() {
  const [user, setUser] = useState(null);
  const [hands, setHands] = useState([]);

  const [imagenPreview, setImagenPreview] = useState(null);
  const [analizando, setAnalizando] = useState(false);
  const [errorIA, setErrorIA] = useState("");
  const [gtoReview, setGtoReview] = useState(null);
  const [camposExtraidos, setCamposExtraidos] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const fileInputRef = useRef(null);

  const [modoManual, setModoManual] = useState(false);
  const [manualForm, setManualForm] = useState({ rawText: "", stake: "", position: "", result: "" });

  const [edicionId, setEdicionId] = useState(null);
  const [edicionForm, setEdicionForm] = useState({ rawText: "", stake: "", position: "", result: "" });
  const [edicionGto, setEdicionGto] = useState(null);
  const [edicionReanalizando, setEdicionReanalizando] = useState(false);
  const [edicionMensaje, setEdicionMensaje] = useState("");

  useEffect(() => {
    cargarManos();
  }, []);

  async function cargarManos() {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) {
      window.location.href = "/login";
      return;
    }
    setUser(authData.user);

    const { data, error } = await supabase
      .from("hands")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error) setHands(data || []);
  }

  async function handleImagenSeleccionada(e) {
    const file = e.target.files[0];
    if (!file) return;
    setErrorIA("");
    setGtoReview(null);
    setCamposExtraidos(null);
    try {
      const comprimida = await comprimirImagen(file);
      setImagenPreview(comprimida);
    } catch (err) {
      setErrorIA("No se pudo procesar la imagen seleccionada.");
    }
  }

  async function analizarConIA() {
    if (!imagenPreview) return;
    setAnalizando(true);
    setErrorIA("");
    setGtoReview(null);
    setCamposExtraidos(null);

    try {
      const limitRes = await fetch("/api/check-limit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user?.id, tipo: "hand" }),
      });
      const limitData = await limitRes.json();
      if (!limitData.permitido) {
        setErrorIA(limitData.mensaje || "Límite de análisis alcanzado.");
        setAnalizando(false);
        return;
      }

      const [header, base64Data] = imagenPreview.split(",");
      const mediaType = header.match(/data:(.*);base64/)?.[1] || "image/png";

      const res = await fetch("/api/analyze-hand-gpt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64Data, mediaType }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setErrorIA(data.error || "Error analizando la imagen.");
        setAnalizando(false);
        return;
      }

      let textoFinal = data.summary_text || "";
      if (data.hero_cards) textoFinal = `Cartas: ${data.hero_cards}\n${textoFinal}`;

      setCamposExtraidos({
        rawText: textoFinal,
        stake: data.stake || "",
        position: data.position || "",
        result: data.result !== null && data.result !== undefined ? String(data.result) : "",
      });

      if (data.gto) setGtoReview(data.gto);
    } catch (err) {
      setErrorIA("Error de red al analizar la imagen.");
    }

    setAnalizando(false);
  }

  function formatearGto(gto) {
    const partes = [];
    if (gto.preflop) partes.push(`Preflop (${gto.preflop.score ?? "—"}/10): ${gto.preflop.comment || ""}`);
    if (gto.flop) partes.push(`Flop (${gto.flop.score ?? "—"}/10): ${gto.flop.comment || ""}`);
    if (gto.turn) partes.push(`Turn (${gto.turn.score ?? "—"}/10): ${gto.turn.comment || ""}`);
    if (gto.river) partes.push(`River (${gto.river.score ?? "—"}/10): ${gto.river.comment || ""}`);
    if (gto.overall_comment) partes.push(`Resumen: ${gto.overall_comment}`);
    if (gto.recommended_lesson_title) partes.push(`Lección recomendada: ${gto.recommended_lesson_title}`);
    return partes.join("\n");
  }

  async function guardarManoDesdeAnalisis() {
    if (!camposExtraidos) return;
    setMensaje("");

    const { data: nuevaMano, error } = await supabase
      .from("hands")
      .insert({
        user_id: user.id,
        raw_text: camposExtraidos.rawText,
        stake: camposExtraidos.stake,
        result: camposExtraidos.result === "" ? null : Number(camposExtraidos.result),
        position: camposExtraidos.position,
        played_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      setMensaje(`Error: ${error.message}`);
      return;
    }

    if (gtoReview) {
      await supabase.from("notes").insert({
        user_id: user.id,
        hand_id: nuevaMano.id,
        content: `[Análisis GTO]\n${formatearGto(gtoReview)}`,
      });
    }

    setMensaje("Mano y análisis guardados.");
    setImagenPreview(null);
    setCamposExtraidos(null);
    setGtoReview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    cargarManos();
  }

  async function guardarManoManual() {
    setMensaje("");
    const { error } = await supabase.from("hands").insert({
      user_id: user.id,
      raw_text: manualForm.rawText,
      stake: manualForm.stake,
      result: manualForm.result === "" ? null : Number(manualForm.result),
      position: manualForm.position,
      played_at: new Date().toISOString(),
    });
    if (error) {
      setMensaje(`Error: ${error.message}`);
      return;
    }
    setMensaje("Mano guardada.");
    setManualForm({ rawText: "", stake: "", position: "", result: "" });
    setModoManual(false);
    cargarManos();
  }

  async function borrarMano(id) {
    await supabase.from("hands").delete().eq("id", id);
    cargarManos();
  }

  function iniciarEdicion(h) {
    setEdicionId(h.id);
    setEdicionForm({
      rawText: h.raw_text || "",
      stake: h.stake || "",
      position: h.position || "",
      result: h.result ?? "",
    });
    setEdicionGto(null);
    setEdicionMensaje("");
  }

  function cancelarEdicion() {
    setEdicionId(null);
    setEdicionGto(null);
    setEdicionMensaje("");
  }

  async function guardarEdicion() {
    setEdicionMensaje("");
    const { error } = await supabase
      .from("hands")
      .update({
        raw_text: edicionForm.rawText,
        stake: edicionForm.stake,
        position: edicionForm.position,
        result: edicionForm.result === "" ? null : Number(edicionForm.result),
      })
      .eq("id", edicionId);

    if (error) {
      setEdicionMensaje(`Error: ${error.message}`);
      return;
    }
    setEdicionMensaje("Cambios guardados.");
    cargarManos();
  }

  async function reanalizarConIA() {
    setEdicionReanalizando(true);
    setEdicionGto(null);
    setEdicionMensaje("");

    try {
      const res = await fetch("/api/reanalyze-hand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edicionForm),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setEdicionMensaje(data.error || "Error al reanalizar.");
      } else {
        setEdicionGto(data.gto);
      }
    } catch (err) {
      setEdicionMensaje("Error de red al reanalizar.");
    }

    setEdicionReanalizando(false);
  }

  async function guardarAnalisisReanalizado() {
    if (!edicionGto) return;
    await supabase.from("notes").insert({
      user_id: user.id,
      hand_id: edicionId,
      content: `[Análisis GTO - revisado]\n${formatearGto(edicionGto)}`,
    });
    setEdicionMensaje("Análisis guardado como nota.");
  }

  return (
    <div>
      <div className="card">
        <h2>Cargar mano</h2>
        <p style={{ color: "var(--slate)", marginBottom: "1rem" }}>
          Sube una captura y la IA la analiza como coach: extrae los datos y te califica cada calle del 1 al 10.
        </p>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImagenSeleccionada} />
        {imagenPreview && (
          <img src={imagenPreview} alt="preview" style={{ maxWidth: "100%", borderRadius: "6px", marginBottom: "1rem" }} />
        )}
        <button type="button" onClick={analizarConIA} disabled={!imagenPreview || analizando}>
          {analizando ? "Analizando..." : "Analizar mano"}
        </button>
        {errorIA && <p style={{ color: "var(--crimson)", marginTop: "1rem" }}>{errorIA}</p>}

        {!camposExtraidos && (
          <p style={{ marginTop: "1.5rem" }}>
            <a href="#" onClick={(e) => { e.preventDefault(); setModoManual(!modoManual); }} style={{ fontSize: "0.85rem" }}>
              {modoManual ? "Ocultar" : "¿Sin captura? Agregar manualmente"}
            </a>
          </p>
        )}

        {modoManual && !camposExtraidos && (
          <div style={{ marginTop: "1rem", borderTop: "1px solid var(--line)", paddingTop: "1rem" }}>
            <label>Descripción de la mano</label>
            <textarea rows={4} value={manualForm.rawText} onChange={(e) => setManualForm({ ...manualForm, rawText: e.target.value })} />
            <label>Stake</label>
            <input value={manualForm.stake} onChange={(e) => setManualForm({ ...manualForm, stake: e.target.value })} />
            <label>Posición</label>
            <input value={manualForm.position} onChange={(e) => setManualForm({ ...manualForm, position: e.target.value })} />
            <label>Resultado (BB)</label>
            <input type="number" step="0.1" value={manualForm.result} onChange={(e) => setManualForm({ ...manualForm, result: e.target.value })} />
            <button type="button" onClick={guardarManoManual}>Guardar mano</button>
          </div>
        )}
      </div>

      {camposExtraidos && (
        <div className="card">
          <h2>Revisa antes de guardar</h2>
          <p style={{ color: "var(--slate)", marginBottom: "1rem" }}>
            Corrige cualquier dato que la IA haya leído mal.
          </p>
          <label>Descripción</label>
          <textarea
            rows={5}
            value={camposExtraidos.rawText}
            onChange={(e) => setCamposExtraidos({ ...camposExtraidos, rawText: e.target.value })}
          />
          <label>Stake</label>
          <input value={camposExtraidos.stake} onChange={(e) => setCamposExtraidos({ ...camposExtraidos, stake: e.target.value })} />
          <label>Posición</label>
          <input value={camposExtraidos.position} onChange={(e) => setCamposExtraidos({ ...camposExtraidos, position: e.target.value })} />
          <label>Resultado (BB)</label>
          <input type="number" step="0.1" value={camposExtraidos.result} onChange={(e) => setCamposExtraidos({ ...camposExtraidos, result: e.target.value })} />
          <button type="button" onClick={guardarManoDesdeAnalisis}>Guardar mano</button>
        </div>
      )}

      <GtoCard gto={gtoReview} />

      {mensaje && <p style={{ marginBottom: "1rem" }}>{mensaje}</p>}

      <div className="card">
        <h2>Historial de manos</h2>
        <table>
          <thead>
            <tr><th>Fecha</th><th>Stake</th><th>Posición</th><th>Resultado</th><th></th></tr>
          </thead>
          <tbody>
            {hands.map((h) =>
              edicionId === h.id ? (
                <tr key={h.id}>
                  <td colSpan={5}>
                    <div style={{ padding: "0.75rem 0" }}>
                      <label>Descripción</label>
                      <textarea
                        rows={4}
                        value={edicionForm.rawText}
                        onChange={(e) => setEdicionForm({ ...edicionForm, rawText: e.target.value })}
                      />
                      <div style={{ display: "flex", gap: "0.75rem" }}>
                        <div style={{ flex: 1 }}>
                          <label>Stake</label>
                          <input value={edicionForm.stake} onChange={(e) => setEdicionForm({ ...edicionForm, stake: e.target.value })} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label>Posición</label>
                          <input value={edicionForm.position} onChange={(e) => setEdicionForm({ ...edicionForm, position: e.target.value })} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label>Resultado (BB)</label>
                          <input type="number" step="0.1" value={edicionForm.result} onChange={(e) => setEdicionForm({ ...edicionForm, result: e.target.value })} />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                        <button type="button" onClick={guardarEdicion}>Guardar cambios</button>
                        <button type="button" onClick={reanalizarConIA} disabled={edicionReanalizando} style={{ background: "transparent", color: "var(--cream)", border: "1px solid var(--line)" }}>
                          {edicionReanalizando ? "Reanalizando..." : "Reanalizar con IA"}
                        </button>
                        <button type="button" onClick={cancelarEdicion} style={{ background: "transparent", color: "var(--cream)", border: "1px solid var(--line)" }}>
                          Cancelar
                        </button>
                      </div>
                      {edicionMensaje && <p style={{ marginTop: "0.5rem" }}>{edicionMensaje}</p>}

                      {edicionGto && (
                        <div style={{ marginTop: "1rem", borderTop: "1px solid var(--line)", paddingTop: "1rem" }}>
                          <ScoreBadge label="Preflop" score={edicionGto.preflop?.score} comment={edicionGto.preflop?.comment} />
                          <ScoreBadge label="Flop" score={edicionGto.flop?.score} comment={edicionGto.flop?.comment} />
                          <ScoreBadge label="Turn" score={edicionGto.turn?.score} comment={edicionGto.turn?.comment} />
                          <ScoreBadge label="River" score={edicionGto.river?.score} comment={edicionGto.river?.comment} />
                          {edicionGto.overall_comment && <p style={{ color: "var(--slate)" }}>{edicionGto.overall_comment}</p>}
                          {edicionGto.recommended_lesson_slug && edicionGto.recommended_lesson_title && (
                            <a href={`/teoria?slug=${edicionGto.recommended_lesson_slug}`}>
                              <button type="button" style={{ marginTop: "0.5rem" }}>
                                Ver lección: {edicionGto.recommended_lesson_title} →
                              </button>
                            </a>
                          )}
                          <div>
                            <button type="button" onClick={guardarAnalisisReanalizado} style={{ marginTop: "0.5rem" }}>
                              Guardar análisis como nota
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={h.id}>
                  <td>{new Date(h.created_at).toLocaleDateString()}</td>
                  <td>{h.stake}</td>
                  <td>{h.position}</td>
                  <td className={Number(h.result) >= 0 ? "pos" : "neg"}>
                    {Number(h.result) >= 0 ? "+" : ""}{h.result}
                  </td>
                  <td style={{ display: "flex", gap: "0.4rem" }}>
                    <button onClick={() => iniciarEdicion(h)} style={{ background: "transparent", color: "var(--cream)", border: "1px solid var(--line)" }}>
                      ✏️
                    </button>
                    <button onClick={() => borrarMano(h.id)} style={{ background: "var(--crimson)", color: "var(--cream)" }}>
                      Borrar
                    </button>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
        {hands.length === 0 && <p style={{ color: "var(--slate)" }}>Aún no has cargado manos.</p>}
      </div>
    </div>
  );
}
