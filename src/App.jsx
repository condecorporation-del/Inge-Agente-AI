import { useEffect, useRef, useState } from "react";
import { useSupabaseProjects } from "./hooks/useDashboardData";
import { supabase } from "./lib/supabase";
import {
  archiveProjectById,
  deleteArchivedProjectById,
  insertProjectFromDraft,
  persistProjectPatch,
} from "./lib/projectSupabase";
import { Sidebar } from "./components/layout/Sidebar";
import { Overview } from "./components/overview/Overview";
import { ArchivoView } from "./components/archive/ArchivoView";
import { AddProjectForm } from "./components/project/AddProjectForm";
import { ProjectHeader } from "./components/project/ProjectHeader";
import { ResumenTab } from "./components/project/tabs/ResumenTab";
import { GastosTab } from "./components/project/tabs/GastosTab";
import { CobrosTab } from "./components/project/tabs/CobrosTab";
import { TareasTab } from "./components/project/tabs/TareasTab";
import { LoginScreen } from "./components/auth/LoginScreen";
import "./App.css";

const TABS = [
  { k: "resumen", l: "📊 Resumen" },
  { k: "gastos", l: "🧾 Gastos" },
  { k: "cobros", l: "💰 Cobros" },
  { k: "tareas", l: "✅ Tareas" },
];

function DashboardShell({ onSignOut }) {
  const { projects, loading, error, refetch } = useSupabaseProjects();
  const projectsRef = useRef(projects);
  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  const [activeId, setActiveId] = useState(null);
  const [tab, setTab] = useState("resumen");
  const [addingP, setAddingP] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState(null); // null | 'archivo'
  const [viewArchivedId, setViewArchivedId] = useState(null);

  // Derived collections
  const activeProjects = projects.filter((p) => !p.archivado);
  const archivedProjects = projects.filter((p) => p.archivado);

  // Resolve current project (active or archived read-only)
  const project = projects.find((p) => p.id === (viewArchivedId ?? activeId));
  const isReadOnly = !!viewArchivedId;

  // ── Mutations (Supabase + estado local) ─────────────────────────────
  const updP = (id, ch) =>
    (async () => {
      const prev = projectsRef.current.find((p) => p.id === id);
      if (!prev) return;
      try {
        await persistProjectPatch(prev, ch);
        await refetch();
      } catch (e) {
        console.error(e?.message || e);
      }
    })();

  const addProject = async (p) => {
    try {
      const created = await insertProjectFromDraft({ ...p, archivado: false, fecha_archivado: null });
      setActiveId(created.id);
      setTab("resumen");
      setAddingP(false);
      setActiveView(null);
      await refetch();
    } catch (e) {
      console.error(e?.message || e);
    }
  };

  const eliminarArchivado = (id) => {
    void (async () => {
      try {
        await deleteArchivedProjectById(id);
        await refetch();
      } catch (e) {
        console.error(e?.message || e);
      }
    })();
  };

  // ── Navigation ─────────────────────────────────────────────────────
  const closeSidebar = () => setSidebarOpen(false);

  const selectProject = (id) => {
    setActiveId(id);
    setTab("resumen");
    setAddingP(false);
    setViewArchivedId(null);
    setActiveView(null);
    closeSidebar();
  };

  const goOverview = () => {
    setActiveId(null);
    setAddingP(false);
    setViewArchivedId(null);
    setActiveView(null);
    closeSidebar();
  };

  const goArchive = () => {
    setActiveId(null);
    setAddingP(false);
    setViewArchivedId(null);
    setActiveView("archivo");
    closeSidebar();
  };

  const viewArchivedProject = (id) => {
    setViewArchivedId(id);
    setActiveView(null);
    setTab("resumen");
  };

  const backToArchive = () => {
    setViewArchivedId(null);
    setActiveView("archivo");
  };

  // ── Archive action (called from ProjectHeader) ─────────────────────
  const handleArchivar = () => {
    if (
      !window.confirm(
        "¿Archivar este proyecto? Se moverá al archivo y dejará de aparecer en el dashboard principal.",
      )
    ) {
      return;
    }
    const id = project.id;
    void (async () => {
      try {
        await archiveProjectById(id);
        setActiveId(null);
        closeSidebar();
        await refetch();
      } catch (e) {
        console.error(e?.message || e);
      }
    })();
  };

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      <Sidebar
        activeId={activeId}
        activeView={activeView}
        archivedCount={archivedProjects.length}
        isOpen={sidebarOpen}
        onAddProject={() => { setAddingP(true); setActiveId(null); setViewArchivedId(null); setActiveView(null); closeSidebar(); }}
        onSelectArchive={goArchive}
        onSelectOverview={goOverview}
        onSelectProject={selectProject}
        onSignOut={onSignOut}
        projects={activeProjects}
      />

      <main className="app-main">
        <button
          type="button"
          className="mobile-hamburger"
          aria-label="Abrir menu"
          onClick={() => setSidebarOpen((open) => !open)}
        >
          ☰
        </button>
        {error && (
          <div className="data-load-banner data-load-banner--error" role="alert">
            <span>No se pudieron cargar los proyectos: {error}</span>
            <button type="button" className="data-load-banner__btn" onClick={() => refetch()}>
              Reintentar
            </button>
          </div>
        )}
        {loading && projects.length === 0 && !error && (
          <div className="data-load-banner" role="status">
            Cargando proyectos…
          </div>
        )}
        {addingP && (
          <div className="app-main__form">
            <AddProjectForm onAdd={addProject} onClose={() => setAddingP(false)} />
          </div>
        )}

        {/* Overview — only non-archived projects */}
        {!activeId && !addingP && !viewArchivedId && activeView !== "archivo" && (
          <div className="app-main__scroll">
            <Overview projects={activeProjects} onSelect={selectProject} />
          </div>
        )}

        {/* Archive view */}
        {activeView === "archivo" && !viewArchivedId && !addingP && (
          <div className="app-main__scroll">
            <ArchivoView
              projects={archivedProjects}
              onEliminar={eliminarArchivado}
              onViewDetail={viewArchivedProject}
            />
          </div>
        )}

        {/* Project detail (active or archived read-only) */}
        {project && !addingP && (
          <>
            <ProjectHeader
              isReadOnly={isReadOnly}
              onArchivar={handleArchivar}
              onBack={isReadOnly ? backToArchive : () => setActiveId(null)}
              onTabChange={setTab}
              onUpdate={(ch) => updP(project.id, ch)}
              project={project}
              tab={tab}
              tabs={TABS}
            />
            <div className="app-main__content">
              {tab === "resumen" && <ResumenTab p={project} />}
              {tab === "gastos" && (
                <GastosTab p={project} readOnly={isReadOnly} update={(ch) => updP(project.id, ch)} />
              )}
              {tab === "cobros" && (
                <CobrosTab p={project} readOnly={isReadOnly} update={(ch) => updP(project.id, ch)} />
              )}
              {tab === "tareas" && (
                <TareasTab p={project} readOnly={isReadOnly} update={(ch) => updP(project.id, ch)} />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error(error.message);
    }
  };

  if (!authReady) {
    return (
      <div className="app-auth-loading" role="status">
        Verificando sesion...
      </div>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  return <DashboardShell onSignOut={handleSignOut} />;
}
