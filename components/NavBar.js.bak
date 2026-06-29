"use client";

import { useState } from "react";

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/profile", label: "Perfil" },
  { href: "/hands", label: "Manos" },
  { href: "/teoria", label: "Teoría" },
  { href: "/rangos", label: "Rangos" },
  { href: "/tools", label: "Herramientas" },
  { href: "/mtt", label: "MTT" },
];

export default function NavBar() {
  const [open, setOpen] = useState(false);

  return (
    <header>
      <div className="navbar">
        <a href="/" className="nav-logo">Poker Tracker</a>

        <div className="nav-links-desktop">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>{l.label}</a>
          ))}
        </div>

        <button
          className="nav-toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {open && (
        <div className="nav-mobile-panel">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
