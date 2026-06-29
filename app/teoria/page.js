"use client";
export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

function TeoriaContenido() {
  const [articles, setArticles] = useState([]);
  const [abierto, setAbierto] = useState(null);
  const searchParams = useSearchParams();

  useEffect(() => {
    cargarArticulos();
  }, []);

  async function cargarArticulos() {
    const { data, error } = await supabase.from("theory_articles").select("*").order("category");
    if (!error) {
      setArticles(data || []);
      const slug = searchParams.get("slug");
      if (slug) {
        const match = (data || []).find((a) => a.slug === slug);
        if (match) setAbierto(match.id);
      }
    }
  }

  return (
    <div className="card">
      <h2>Teoría / Glosario</h2>
      {articles.map((a) => (
        <div
          key={a.id}
          id={a.slug}
          style={{
            borderBottom: "1px solid var(--line)",
            padding: "0.75rem 0",
            background: abierto === a.id ? "rgba(255,255,255,0.03)" : "transparent",
          }}
        >
          <h3 style={{ cursor: "pointer", margin: 0, fontSize: "1.1rem" }} onClick={() => setAbierto(abierto === a.id ? null : a.id)}>
            {a.title} <small style={{ color: "var(--slate)" }}>[{a.category}]</small>
          </h3>
          {abierto === a.id && <p style={{ color: "var(--slate)" }}>{a.content}</p>}
        </div>
      ))}
      {articles.length === 0 && (
        <p style={{ color: "var(--slate)" }}>No hay artículos todavía.</p>
      )}
    </div>
  );
}

export default function TeoriaPage() {
  return (
    <Suspense fallback={<div className="card">Cargando...</div>}>
      <TeoriaContenido />
    </Suspense>
  );
}
