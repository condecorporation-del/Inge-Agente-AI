import { useState, useRef, useEffect } from "react";
import "./AgentPanel.css";

const INITIAL_MESSAGES = [
  {
    id: 1,
    from: "agent",
    text: "Hola! Soy tu asistente ING. ¿En qué puedo ayudarte hoy?",
    time: "9:01",
  },
  {
    id: 2,
    from: "user",
    text: "¿Cuánto me deben en total?",
    time: "9:03",
  },
  {
    id: 3,
    from: "agent",
    text: "Tienes $124,500 por cobrar distribuidos en 3 proyectos activos. Casa Hernández es el más urgente.",
    time: "9:03",
  },
  {
    id: 4,
    from: "user",
    text: "¿Qué tareas están pendientes esta semana?",
    time: "9:05",
  },
  {
    id: 5,
    from: "agent",
    text: "Tienes 4 tareas críticas pendientes en Casa Hernández y Torre Mirador. ¿Quieres que te las detalle?",
    time: "9:05",
  },
];

const QUICK_ACTIONS = [
  { id: "dia", label: "📊 Resumen del día" },
  { id: "mes", label: "📋 Reporte mensual" },
  { id: "fact", label: "💰 Facturas pendientes" },
];

function getNow() {
  return new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
}

export function AgentPanel({ open, onClose }) {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [actionState, setActionState] = useState({}); // { [id]: "sending" | "done" }
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  const handleAction = (id) => {
    if (actionState[id]) return;
    setActionState((s) => ({ ...s, [id]: "sending" }));
    setTimeout(() => {
      setActionState((s) => ({ ...s, [id]: "done" }));
    }, 1500);
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    const userMsg = { id: Date.now(), from: "user", text, time: getNow() };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setTimeout(() => {
      const agentMsg = {
        id: Date.now() + 1,
        from: "agent",
        text: "Procesando tu solicitud...",
        time: getNow(),
      };
      setMessages((m) => [...m, agentMsg]);
    }, 1500);
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <div
        className={`agent-overlay ${open ? "is-open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`agent-panel ${open ? "is-open" : ""}`} aria-label="Agente IA">
        {/* Header */}
        <div className="agent-panel__header">
          <div className="agent-panel__header-info">
            <div className="agent-panel__title-row">
              <span className="agent-dot" />
              <span className="agent-panel__title">Agente ING</span>
            </div>
            <div className="agent-panel__subtitle">Conectado vía Telegram · n8n</div>
          </div>
          <button className="agent-panel__close" onClick={onClose} aria-label="Cerrar panel">
            ✕
          </button>
        </div>

        {/* Quick actions */}
        <div className="agent-panel__actions">
          <div className="agent-panel__section-label">Acciones rápidas</div>
          <div className="agent-panel__actions-grid">
            {QUICK_ACTIONS.map((a) => (
              <button
                key={a.id}
                className={`agent-action-btn ${actionState[a.id] ? "is-sent" : ""}`}
                onClick={() => handleAction(a.id)}
                disabled={!!actionState[a.id]}
              >
                {actionState[a.id] === "sending" && (
                  <span className="agent-spinner" />
                )}
                {actionState[a.id] === "done" ? (
                  <span className="agent-action-done">✓ Solicitud enviada al agente vía Telegram</span>
                ) : actionState[a.id] === "sending" ? (
                  <span>Enviando al agente...</span>
                ) : (
                  a.label
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Chat */}
        <div className="agent-panel__chat-section">
          <div className="agent-panel__section-label">Últimos mensajes</div>
          <div className="agent-panel__messages">
            {messages.map((m) => (
              <div key={m.id} className={`agent-bubble-row ${m.from === "user" ? "is-user" : ""}`}>
                <div className={`agent-bubble ${m.from === "user" ? "agent-bubble--user" : "agent-bubble--agent"}`}>
                  <span className="agent-bubble__text">{m.text}</span>
                  <span className="agent-bubble__time">{m.time}</span>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="agent-panel__input-row">
            <input
              className="agent-panel__input"
              placeholder="Escribe un mensaje..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
            />
            <button
              className="agent-panel__send"
              onClick={handleSend}
              disabled={!input.trim()}
              aria-label="Enviar"
            >
              ➤
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="agent-panel__footer">
          <div className="agent-panel__footer-text">
            Las respuestas reales llegarán por Telegram · Powered by Claude + n8n
          </div>
          <div className="agent-panel__status">
            <span className="agent-dot agent-dot--sm" />
            Agente activo
          </div>
        </div>
      </aside>
    </>
  );
}
