import { useState } from "react";
import { fDate, PCT, today, uid } from "../../../constants";
import { Bar } from "../../ui/Bar";
import { Btn } from "../../ui/Btn";
import { Inp } from "../../ui/Inp";
import "./TareasTab.css";

/**
 * Tras cambiar la lista de tareas: actualiza avance/status en proyecto (Supabase vía `update`).
 * Sin tareas → no modifica avance ni status.
 */
function patchProyectoFromTareas(prevProyecto, nuevasTareas) {
  const n = nuevasTareas.length;
  if (n === 0) {
    return { tareas: nuevasTareas };
  }
  const hechas = nuevasTareas.filter((t) => t.hecha).length;
  const todasHechas = hechas === n;
  const avance = Math.round((hechas / n) * 100);
  if (todasHechas) {
    return { tareas: nuevasTareas, avance: 100, status: "terminado" };
  }
  let status = prevProyecto.status;
  if (prevProyecto.status === "terminado") {
    status = "activo";
  }
  return { tareas: nuevasTareas, avance, status };
}

export function TareasTab({ p, update, readOnly = false }) {
  const [f, setF] = useState({ nombre: "", fecha: today() });
  const [open, setOpen] = useState(false);
  const hechas = p.tareas.filter((t) => t.hecha).length;

  const addT = () => {
    if (!f.nombre) return;
    const nuevas = [...p.tareas, { id: uid(), ...f, hecha: false }];
    update(patchProyectoFromTareas(p, nuevas));
    setF({ nombre: "", fecha: today() });
    setOpen(false);
  };
  const toggle = (id) => {
    const nuevas = p.tareas.map((t) => (t.id === id ? { ...t, hecha: !t.hecha } : t));
    update(patchProyectoFromTareas(p, nuevas));
  };
  const del = (id) => {
    const nuevas = p.tareas.filter((t) => t.id !== id);
    update(patchProyectoFromTareas(p, nuevas));
  };

  return (
    <div className="tareas-tab">
      <section className="panel tareas-tab__timeline">
        <div className="tareas-tab__timeline-head">
          <span>Cronograma</span>
          <strong>
            {hechas}/{p.tareas.length}
          </strong>
        </div>
        <Bar value={hechas} max={p.tareas.length || 1} color="#7C3AED" h={10} />
        <div className="tareas-tab__timeline-sub">{PCT(hechas, p.tareas.length || 1)}% completado</div>
      </section>

      <div className="tareas-tab__actions">
        {!readOnly && !open && <Btn onClick={() => setOpen(true)}>+ Agregar tarea</Btn>}
      </div>

      {!readOnly && open && (
        <div className="form-panel">
          <div className="form-panel__title">Nueva tarea</div>
          <div className="form-grid">
            <Inp label="Tarea" placeholder="Instalación hidráulica..." value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
            <Inp label="Fecha límite" type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} />
          </div>
          <div className="form-actions">
            <Btn onClick={addT}>Guardar</Btn>
            <Btn variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Btn>
          </div>
        </div>
      )}

      <div className="tareas-tab__list">
        {p.tareas.map((t, i) => (
          <div className={`tareas-tab__item ${t.hecha ? "is-done" : ""}`} key={t.id}>
            <button className="tareas-tab__check" disabled={readOnly} onClick={readOnly ? undefined : () => toggle(t.id)} type="button">
              {t.hecha && <span>✓</span>}
            </button>
            <span className="tareas-tab__index">{i + 1}.</span>
            <span className="tareas-tab__name">{t.nombre}</span>
            <span className="tareas-tab__date">📅 {fDate(t.fecha)}</span>
            {!readOnly && (
              <button className="icon-button" onClick={() => del(t.id)}>✕</button>
            )}
          </div>
        ))}
        {!p.tareas.length && !open && <div className="empty-state">Sin tareas en el cronograma</div>}
      </div>
    </div>
  );
}
