import { ST } from "../../constants";
import { Btn } from "../ui/Btn";
import { Inp } from "../ui/Inp";
import "./AddProjectForm.css";
import "./EditProjectForm.css";
import { useEffect, useState } from "react";

function toDateInput(d) {
  if (!d) return "";
  const s = String(d);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

export function EditProjectForm({ project, onSave, onClose }) {
  const [f, setF] = useState({
    nombre: "",
    cliente: "",
    presupuesto: "",
    ingreso_esperado: "",
    inicio: "",
    fin: "",
    status: "activo",
    notas: "",
  });

  useEffect(() => {
    setF({
      nombre: project.nombre ?? "",
      cliente: project.cliente ?? "",
      presupuesto: String(project.presupuesto ?? ""),
      ingreso_esperado: String(project.ingreso_esperado ?? ""),
      inicio: toDateInput(project.inicio),
      fin: toDateInput(project.fin),
      status: project.status ?? "activo",
      notas: project.notas ?? "",
    });
  }, [project]);

  const go = async () => {
    if (!f.nombre.trim() || !f.cliente.trim() || f.presupuesto === "") return;

    const presupuesto = Number(f.presupuesto);
    const ingreso_esperado = Number(f.ingreso_esperado || 0);
    const patch = {
      nombre: f.nombre.trim(),
      cliente: f.cliente.trim(),
      presupuesto,
      ingreso_esperado,
      inicio: f.inicio,
      fin: f.fin,
      status: f.status,
      notas: f.notas.trim(),
    };

    if (f.status === "terminado" && project.avance < 100) {
      patch.avance = 100;
    }

    await onSave(patch);
  };

  return (
    <div className="add-project-form edit-project-form">
      <div className="form-panel__title" id="edit-project-title">
        Editar proyecto
      </div>
      <div className="form-grid">
        <Inp label="Nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Nombre del proyecto" />
        <Inp label="Cliente" value={f.cliente} onChange={(e) => setF({ ...f, cliente: e.target.value })} placeholder="Nombre del cliente" />
        <Inp label="Presupuesto ($)" type="number" value={f.presupuesto} onChange={(e) => setF({ ...f, presupuesto: e.target.value })} />
        <Inp label="Ingreso esperado ($)" type="number" value={f.ingreso_esperado} onChange={(e) => setF({ ...f, ingreso_esperado: e.target.value })} />
        <Inp label="Fecha inicio" type="date" value={f.inicio} onChange={(e) => setF({ ...f, inicio: e.target.value })} />
        <Inp label="Fecha estimada fin" type="date" value={f.fin} onChange={(e) => setF({ ...f, fin: e.target.value })} />
        <label className="field">
          <span className="field__label">Estado</span>
          <select
            className="field__control"
            value={f.status}
            onChange={(e) => setF({ ...f, status: e.target.value })}
          >
            {Object.entries(ST).map(([k, v]) => (
              <option key={k} value={k}>
                {v.l}
              </option>
            ))}
          </select>
        </label>
        <Inp className="field--wide" label="Notas (opcional)" value={f.notas} onChange={(e) => setF({ ...f, notas: e.target.value })} placeholder="Descripción breve..." />
      </div>
      <div className="form-actions">
        <Btn onClick={go}>Guardar cambios</Btn>
        <Btn variant="ghost" onClick={onClose}>
          Cancelar
        </Btn>
      </div>
    </div>
  );
}
