import { useEffect, useState } from "react";
import { A, fDate } from "../../constants";
import { Badge } from "../ui/Badge";
import { EditProjectForm } from "./EditProjectForm";
import "./ProjectHeader.css";

export function ProjectHeader({ project, onBack, onUpdate, onArchivar, tab, tabs, onTabChange, isReadOnly }) {
  const [editOpen, setEditOpen] = useState(false);
  const canArchive = !isReadOnly && (project.status === "terminado" || project.avance >= 100);

  useEffect(() => {
    setEditOpen(false);
  }, [project.id]);

  return (
    <>
      <header className="project-header">
        {/* Read-only banner for archived projects */}
        {isReadOnly && (
          <div className="project-header__archived-banner">
            📦 Proyecto archivado
            {project.fecha_archivado && (
              <span> — {fDate(project.fecha_archivado.slice(0, 10))}</span>
            )}
          </div>
        )}

        <div className="project-header__top">
          <div>
            <button className="project-header__back" onClick={onBack}>
              {isReadOnly ? "← Archivo" : "← Dashboard"}
            </button>
            <h1>{project.nombre}</h1>
            <div className="project-header__meta">
              👤 {project.cliente} &nbsp;·&nbsp; 📅 {fDate(project.inicio)} → {fDate(project.fin)}
            </div>
          </div>

          <div className="project-header__badges">
            <Badge status={project.status} />
            {!isReadOnly && (
              <button
                className="project-header__edit-btn"
                onClick={() => setEditOpen(true)}
                type="button"
              >
                ✏️ Editar proyecto
              </button>
            )}
            {canArchive && (
              <button className="project-header__archive-btn" onClick={onArchivar}>
                📦 Archivar proyecto
              </button>
            )}
          </div>
        </div>

        <div className="project-header__progress">
          <span>Avance de obra</span>
          <input
            disabled={isReadOnly}
            max={100}
            min={0}
            onChange={(e) =>
              onUpdate({
                avance: Number(e.target.value),
                status: Number(e.target.value) >= 100 ? "terminado" : "activo",
              })
            }
            step={5}
            style={{ accentColor: A }}
            type="range"
            value={project.avance}
          />
          <strong>{project.avance}%</strong>
        </div>
      </header>

      <nav className="project-tabs">
        {tabs.map((t) => (
          <button className={tab === t.k ? "is-active" : ""} key={t.k} onClick={() => onTabChange(t.k)}>
            {t.l}
          </button>
        ))}
      </nav>

      {editOpen && (
        <div
          aria-labelledby="edit-project-title"
          aria-modal="true"
          className="project-header__modal-root"
          role="dialog"
        >
          <button
            aria-label="Cerrar"
            className="project-header__modal-backdrop"
            onClick={() => setEditOpen(false)}
            type="button"
          />
          <div className="project-header__modal-panel">
            <EditProjectForm
              onClose={() => setEditOpen(false)}
              onSave={async (patch) => {
                await onUpdate(patch);
                setEditOpen(false);
              }}
              project={project}
            />
          </div>
        </div>
      )}
    </>
  );
}
