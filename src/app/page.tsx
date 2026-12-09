import { Chat } from "@/components/chat/Chat";

export default function HomePage() {
  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>Melé</h1>
          <p className="subtitle">Asistente del CD Córdoba Rugby Unión</p>
        </div>
        <span className="badge" title="Partidos, horarios y cuotas son inventados">
          Datos ficticios
        </span>
      </header>
      <Chat />
    </main>
  );
}
