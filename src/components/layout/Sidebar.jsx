import { A, MXN, ST, sumItemsInMxn } from "../../constants";
import "./Sidebar.css";

function LogoMark() {
  return (
    <svg className="sidebar__logo-svg" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path
        d="M6 26V12l10-6 10 6v14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />
      <path d="M11 26V17h10v9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 6v5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
}

function IconOverview() {
  return (
    <svg className="sidebar__nav-icon" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M3 14V6l7-3 7 3v8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 14l7 3 7-3M10 17V10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Sidebar({
  projects,
  activeId,
  activeView,
  archivedCount,
  isOpen,
  onSelectOverview,
  onSelectProject,
  onAddProject,
  onSelectArchive,
  onSignOut,
}) {
  const activos = projects.filter((p) => p.status === "activo").length;
  const pendingCobros = projects.flatMap((p) => p.cobros.filter((c) => !c.cobrado));
  const totalPorCobrarFmt = MXN(sumItemsInMxn(pendingCobros));
  const totalGlobal = projects.reduce((s, p) => s + p.presupuesto, 0);

  return (
    <aside className={`sidebar${isOpen ? " sidebar--open" : ""}`}>
      <div className="sidebar__brand">
        <div className="sidebar__brand-row">
          <span className="sidebar__logo">
            <LogoMark />
          </span>
          <div className="sidebar__brand-text">
            <div className="sidebar__title">Estudio ARQ</div>
            <div className="sidebar__subtitle">Panel de control</div>
          </div>
        </div>
      </div>

      <div className="sidebar__stats">
        <div className="sidebar__stat-card sidebar__stat-card--cyan">
          <span className="sidebar__stat-label">Proyectos activos</span>
          <strong className="sidebar__stat-value">{activos}</strong>
        </div>
        <div className="sidebar__stat-card sidebar__stat-card--accent">
          <span className="sidebar__stat-label">Presupuesto total</span>
          <strong className="sidebar__stat-value">{MXN(totalGlobal)}</strong>
        </div>
        <div className="sidebar__stat-card sidebar__stat-card--amber">
          <span className="sidebar__stat-label">Por cobrar</span>
          <strong className="sidebar__stat-value sidebar__stat-value--emphasis">{totalPorCobrarFmt}</strong>
        </div>
      </div>

      <button
        className={`sidebar__overview ${activeId === null && activeView !== "archivo" ? "is-active" : ""}`}
        onClick={onSelectOverview}
        title="Dashboard general"
        type="button"
      >
        <IconOverview />
        <span className="sidebar__overview-label">Dashboard general</span>
      </button>

      <div className="sidebar__section-label">Proyectos</div>

      <div className="sidebar__projects">
        {projects.map((p) => {
          const active = p.id === activeId;

          return (
            <button
              type="button"
              className={`sidebar__project ${active ? "is-active" : ""}`}
              key={p.id}
              onClick={() => onSelectProject(p.id)}
              title={p.nombre}
            >
              <div className="sidebar__project-header">
                <div className="sidebar__project-title">
                  <span className="sidebar__status-dot" style={{ background: ST[p.status]?.c }} />
                  <span className="sidebar__project-name">{p.nombre}</span>
                </div>
                <span className="sidebar__project-pct">{p.avance}%</span>
              </div>
              <div className="sidebar__client">{p.cliente}</div>
              <div className="sidebar__progress">
                <div className="sidebar__progress-track">
                  <div
                    className="sidebar__progress-fill"
                    style={{ width: `${p.avance}%`, background: active ? "rgba(255,255,255,0.92)" : A }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sidebar__footer">
        <button className="sidebar__add" onClick={onAddProject} title="Nuevo proyecto" type="button">
          + Nuevo proyecto
        </button>
        <button
          className={`sidebar__archive-btn ${activeView === "archivo" ? "is-active" : ""}`}
          onClick={onSelectArchive}
          title="Proyectos archivados"
          type="button"
        >
          <span>Archivo</span>
          {archivedCount > 0 && <span className="sidebar__archive-count">{archivedCount}</span>}
        </button>
        <button className="sidebar__logout-btn" onClick={onSignOut} title="Cerrar sesion" type="button">
          Cerrar sesion
        </button>
      </div>
    </aside>
  );
}
