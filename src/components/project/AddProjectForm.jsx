import { today, uid } from "../../constants";
import { Btn } from "../ui/Btn";
import { Inp } from "../ui/Inp";
import "./AddProjectForm.css";
import { useState } from "react";

export function AddProjectForm({ onAdd, onClose }) {
  const [f, setF] = useState({
    nombre: "",
    cliente: "",
    presupuesto: "",
    ingreso_esperado: "",
    inicio: today(),
    fin: "",
    status: "activo",
    notas: "",
  });

  const go = async () => {
    if (!f.nombre || !f.cliente || !f.presupuesto) return;

    await onAdd({
      id: uid(),
      ...f,
      avance: 0,
      presupuesto: Number(f.presupuesto),
      ingreso_esperado: Number(f.ingreso_esperado || 0),
      gastos: [],
      cobros: [],
      tareas: [],
    });
    onClose();
  };

  return (
    <div className="add-project-form">
      <div className="form-panel__title">Nuevo proyecto</div>
      <div className="form-grid">
        <Inp label="Nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Casa Habitación Pérez..." />
        <Inp label="Cliente" value={f.cliente} onChange={(e) => setF({ ...f, cliente: e.target.value })} placeholder="Nombre del cliente" />
        <Inp label="Presupuesto ($)" type="number" value={f.presupuesto} onChange={(e) => setF({ ...f, presupuesto: e.target.value })} />
        <Inp label="Ingreso esperado ($)" type="number" value={f.ingreso_esperado} onChange={(e) => setF({ ...f, ingreso_esperado: e.target.value })} />
        <Inp label="Fecha inicio" type="date" value={f.inicio} onChange={(e) => setF({ ...f, inicio: e.target.value })} />
        <Inp label="Fecha estimada fin" type="date" value={f.fin} onChange={(e) => setF({ ...f, fin: e.target.value })} />
        <Inp className="field--wide" label="Notas (opcional)" value={f.notas} onChange={(e) => setF({ ...f, notas: e.target.value })} placeholder="Descripción breve..." />
      </div>
      <div className="form-actions">
        <Btn onClick={go}>Crear proyecto</Btn>
        <Btn variant="ghost" onClick={onClose}>
          Cancelar
        </Btn>
      </div>
    </div>
  );
}
