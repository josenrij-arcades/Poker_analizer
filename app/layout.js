import "./globals.css";
import NavBar from "../components/NavBar";

export const metadata = {
  title: "Poker Tracker",
  description: "Tracker de manos, stats y teoría de poker",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <NavBar />
        <main style={{ maxWidth: 800, margin: "0 auto" }}>
          {children}
        </main>
      </body>
    </html>
  );
}
