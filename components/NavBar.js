"use client";

import { useState } from "react";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/hands", label: "Coach IA" },
  { href: "/rangos", label: "Rangos" },
  { href: "/trainer", label: "Trainer" },
  { href: "/mtt", label: "MTT" },
  { href: "/tools", label: "Tools" },
  { href: "/teoria", label: "Teoría" },
  { href: "/profile", label: "Perfil" },
];

export default function NavBar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="navbar">
      <div className="nav-inner">
        <a href="/" className="nav-logo" aria-label="EVLab inicio">
          <span className="nav-mark">EV</span>
          <span className="nav-brand">
            EVLab
            <small>Poker Study Lab</small>
          </span>
        </a>

        <nav className="nav-links-desktop" aria-label="Navegación principal">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>{l.label}</a>
          ))}
        </nav>

        <button
          className="nav-toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {open && (
        <nav className="nav-mobile-panel" aria-label="Navegación móvil">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
