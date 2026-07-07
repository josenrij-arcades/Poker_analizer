"use client";
export const dynamic = "force-dynamic";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { comprimirImagen } from "../../lib/imageCompress";
import CoachResult from "../../components/coach/CoachResult";
import FeedbackCard from "../../components/coach/FeedbackCard";

const STAKES_OPCIONES = [
  "NL2", "NL5", "NL10", "NL25", "NL50",
  "MTT $1-$3", "MTT $3-$10", "MTT $10-$25", "MTT $25+",
];
const POSICIONES_OPCIONES = ["UTG", "UTG+1", "MP", "HJ", "CO", "BTN", "SB", "BB"];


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

function EVCoachIntro() {
  return (
    <section className="card hero-card coach-hero">
      <div className="hero-content">
        <span className="eyebrow">EVCoach · Quick Review</span>
        <h1>Analiza una mano en segundos.</h1>
        <p className="hero-subtitle">
          Sube una captura, deja que la IA lea la acción y recibe feedback calle por calle como si tuvieras un coach revisando contigo.
        </p>
      </div>
    </section>
  );
}

function AnalyzingState() {
  const steps = [
    "Leyendo cartas y posiciones",
    "Detectando acción y resultado",
    "Evaluando decisiones por calle",
    "Construyendo explicación del coach",
  ];

  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 1400);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="analyzing-box">
      <div className="analyzing-step">
        <span className="pulse-dot" />
        <strong>EVCoach está pensando...</strong>
      </div>

      {steps.map((step, index) => (
        <div key={step} className="analyzing-step">
          {index < activeStep ? "✓" : index === activeStep ? "●" : "○"} {step}
        </div>
      ))}
    </div>
  );
}

function UploadCard({
  imagenPreview,
  analizando,
  errorIA,
  fileInputRef,
  handleImagenSeleccionada,
  analizarConIA,
  modoManual,
  setModoManual,
  camposExtraidos,
  manualForm,
  setManualForm,
  guardarManoManual,
}) {
  return (
    <div className="card coach-upload">
      <div>
        <span className="eyebrow">Paso 1</span>
        <h2>Sube tu captura</h2>
        <p className="muted">
          Usa una captura clara de la mano. EVLab comprimirá la imagen automáticamente antes de analizarla.
        </p>
      </div>

      <div className="upload-zone">
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImagenSeleccionada} />
        <div className="upload-icon">📷</div>
        <h3>{imagenPreview ? "Cambiar captura" : "Selecciona una captura"}</h3>
        <p className="muted" style={{ marginBottom: 0 }}>
          JPG, PNG o WEBP. En móvil también puedes elegir una captura reciente.
        </p>
      </div>

      {imagenPreview && (
        <div className="preview-box">
          <span className="stat-label">Vista previa</span>
          <img src={imagenPreview} alt="preview" />
        </div>
      )}

      <button type="button" onClick={analizarConIA} disabled={!imagenPreview || analizando}>
        {analizando ? "Analizando mano..." : "🧠 Analizar mano"}
      </button>

      {analizando && <AnalyzingState />}

      {errorIA && <p style={{ color: "var(--danger)", marginTop: "0.5rem" }}>{errorIA}</p>}

      {!camposExtraidos && (
        <button
          type="button"
          onClick={() => setModoManual(!modoManual)}
          style={{
            marginTop: "0.75rem",
            width: "100%",
            background: "transparent",
            color: "var(--cream)",
            border: "1px dashed var(--line)",
          }}
        >
          {modoManual ? "Ocultar formulario manual" : "✍️ ¿Sin captura? Agregar mano manualmente"}
        </button>
      )}

      {modoManual && !camposExtraidos && (
        <div style={{ marginTop: "1rem", borderTop: "1px solid var(--line)", paddingTop: "1rem" }}>
          <label>Descripción de la mano</label>
          <textarea rows={4} value={manualForm.rawText} onChange={(e) => setManualForm({ ...manualForm, rawText: e.target.value })} />
          <label>Stake</label>
          <select value={manualForm.stake} onChange={(e) => setManualForm({ ...manualForm, stake: e.target.value })}>
                <option value="">Selecciona...</option>
                {STAKES_OPCIONES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
          <label>Posición</label>
          <select value={manualForm.position} onChange={(e) => setManualForm({ ...manualForm, position: e.target.value })}>
                <option value="">Selecciona...</option>
                {POSICIONES_OPCIONES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
          <label>Resultado (BB)</label>
          <input type="number" step="0.1" value={manualForm.result} onChange={(e) => setManualForm({ ...manualForm, result: e.target.value })} />
          <button type="button" onClick={guardarManoManual}>Guardar mano</button>
        </div>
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

      if (!limitRes.ok || limitData.error) {
        setErrorIA(limitData.error || "Error validando límite de análisis.");
        setAnalizando(false);
        return;
      }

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
      } else if (data.gto?.invalid) {
        setEdicionMensaje("La descripción no corresponde a una mano de poker válida. Corrígela e intenta de nuevo.");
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
      <EVCoachIntro />

      <UploadCard
        imagenPreview={imagenPreview}
        analizando={analizando}
        errorIA={errorIA}
        fileInputRef={fileInputRef}
        handleImagenSeleccionada={handleImagenSeleccionada}
        analizarConIA={analizarConIA}
        modoManual={modoManual}
        setModoManual={setModoManual}
        camposExtraidos={camposExtraidos}
        manualForm={manualForm}
        setManualForm={setManualForm}
        guardarManoManual={guardarManoManual}
      />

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
          <select value={camposExtraidos.stake} onChange={(e) => setCamposExtraidos({ ...camposExtraidos, stake: e.target.value })}>
                <option value="">Selecciona...</option>
                {STAKES_OPCIONES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
          <label>Posición</label>
          <select value={camposExtraidos.position} onChange={(e) => setCamposExtraidos({ ...camposExtraidos, position: e.target.value })}>
                <option value="">Selecciona...</option>
                {POSICIONES_OPCIONES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
          <label>Resultado (BB)</label>
          <input type="number" step="0.1" value={camposExtraidos.result} onChange={(e) => setCamposExtraidos({ ...camposExtraidos, result: e.target.value })} />
          <button type="button" onClick={guardarManoDesdeAnalisis}>Guardar mano</button>
        </div>
      )}

      <CoachResult gto={gtoReview} />
      <FeedbackCard user={user} gto={gtoReview} />

      {mensaje && <p style={{ marginBottom: "1rem" }}>{mensaje}</p>}

      <div className="card">
        <h2>Historial de manos</h2>
        <table className="tabla-historial">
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
                          <select value={edicionForm.stake} onChange={(e) => setEdicionForm({ ...edicionForm, stake: e.target.value })}>
                <option value="">Selecciona...</option>
                {STAKES_OPCIONES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
                        </div>
                        <div style={{ flex: 1 }}>
                          <label>Posición</label>
                          <select value={edicionForm.position} onChange={(e) => setEdicionForm({ ...edicionForm, position: e.target.value })}>
                <option value="">Selecciona...</option>
                {POSICIONES_OPCIONES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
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
                  <td>{new Date(h.created_at).toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" })} {new Date(h.created_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}</td>
                  <td>{h.stake}</td>
                  <td>{h.position}</td>
                  <td className={h.result == null ? "" : Number(h.result) >= 0 ? "pos" : "neg"}>
                    {h.result == null || h.result === "" ? "—" : `${Number(h.result) >= 0 ? "+" : ""}${h.result} BB`}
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
