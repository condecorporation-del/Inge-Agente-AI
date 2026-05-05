import { fDate, MXN, PCT } from "../../constants";
import "./ArchivoView.css";

function exportJson(project) {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${project.nombre.replace(/\s+/g, "-").toLowerCase()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function ArchivedCard({ project, onViewDetail, onEliminar }) {
  const totalGastado = project.gastos.reduce((s, g) => s + g.monto, 0);
  const ganancia = project.ingreso_esperado - totalGastado;
  const margen = PCT(ganancia, project.ingreso_esperado);

  const handleEliminar = () => {
    if (window.confirm(`¿Eliminar permanentemente "${project.nombre}"? Esta acción no se puede deshacer.`)) {
      onEliminar(project.id);
    }
  };

  return (
    <div className="archivo-card">
      <div className="archivo-card__header">
        <div>
          <div className="archivo-card__name">{project.nombre}</div>
          <div className="archivo-card__client">{project.cliente}</div>
        </div>
        <span className="archivo-card__badge">📦 Archivado</span>
      </div>

      {project.fecha_archivado && (
        <div className="archivo-card__date">
          Archivado el {fDate(project.fecha_archivado.slice(0, 10))}
        </div>
      )}

      <div className="archivo-card__stats">
        <div className="archivo-card__stat">
          <span>Presupuesto</span>
          <strong>{MXN(project.presupuesto)}</strong>
        </div>
        <div className="archivo-card__stat">
          <span>Ganancia bruta</span>
          <strong className={ganancia >= 0 ? "is-positive" : "is-negative"}>{MXN(ganancia)}</strong>
        </div>
        <div className="archivo-card__stat">
          <span>Margen</span>
          <strong className={margen >= 0 ? "is-positive" : "is-negative"}>{margen}%</strong>
        </div>
      </div>

      <div className="archivo-card__actions">
        <button className="archivo-card__btn archivo-card__btn--detail" onClick={() => onViewDetail(project.id)}>
          Ver detalle
        </button>
        <button className="archivo-card__btn archivo-card__btn--export" onClick={() => exportJson(project)}>
          Exportar JSON
        </button>
        <button className="archivo-card__btn archivo-card__btn--delete" onClick={handleEliminar}>
          🗑️ Eliminar
        </button>
      </div>
    </div>
  );
}

export function ArchivoView({ projects, onViewDetail, onEliminar }) {
  return (
    <div className="archivo-view">
      <div className="archivo-view__header">
        <h2 className="archivo-view__title">📦 Proyectos archivados</h2>
        <span className="archivo-view__count">{projects.length} proyecto{projects.length !== 1 ? "s" : ""}</span>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">No hay proyectos archivados</div>
      ) : (
        <div className="archivo-view__grid">
          {projects.map((p) => (
            <ArchivedCard
              key={p.id}
              project={p}
              onViewDetail={onViewDetail}
              onEliminar={onEliminar}
            />
          ))}
        </div>
      )}
    </div>
  );
}
