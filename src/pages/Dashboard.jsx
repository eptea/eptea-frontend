import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, gql } from "@apollo/client";
import NavBar from "../layouts/Navbar";
import Sidebar from "../layouts/Sidebar";
import { useAuth } from "../context/AuthContext";

/* ================= QUERIES E MUTATIONS ================= */

const GET_DASHBOARD_STATS = gql`
  query DashboardStats {
    dashboardStats
  }
`;

const GET_NOTIFICATIONS = gql`
  query Notifications {
    myNotifications {
      id
      notificationType
      message
      changeLevel
      createdAt
      isRead
      teacherSubjectId
      teacherClassGroupId
      forumTeacherId
      student {
        id
        firstName
        lastName
      }
      actor {
        id
        firstName
        userType
      }
      subject {
        id
        name
      }
      classGroup {
        id
        name
      }
      document {
        id
        title
      }
      observation {
        id
      }
    }
  }
`;

const MARK_NOTIFICATION_AS_READ = gql`
  mutation MarkAsRead($id: ID!) {
    markNotificationAsRead(id: $id) {
      success
    }
  }
`;

/* ================= HELPERS ================= */

function extractNumericId(relayOrRawId) {
  if (!relayOrRawId) return null;
  const str = String(relayOrRawId);
  if (/^\d+$/.test(str)) return str;

  try {
    const decoded = atob(str);
    const parts = decoded.split(":");
    const lastPart = parts[parts.length - 1];
    return /^\d+$/.test(lastPart) ? lastPart : str;
  } catch {
    return str;
  }
}

function getNotificationMeta(notification) {
  const type = notification?.notificationType || "";
  const lower = (notification?.message || "").toLowerCase();

  if (type === "DOCUMENT_UPLOAD" || lower.includes("documento")) {
    return {
      key: "DOCUMENT_UPLOAD",
      label: "Documento",
      actionLabel: "Ver documento →",
      badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
      borderClass: "bg-purple-50/60 border-purple-500",
    };
  }

  if (type === "FORUM_MESSAGE" || lower.includes("fórum") || lower.includes("forum")) {
    return {
      key: "FORUM_MESSAGE",
      label: "Fórum",
      actionLabel: "Abrir mensagem →",
      badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
      borderClass: "bg-sky-50/60 border-sky-500",
    };
  }

  if (notification?.changeLevel === "HIGH") {
    return {
      key: "DOSSIER_UPDATE",
      label: "Perfil • Alta",
      actionLabel: "Abrir →",
      badgeClass: "bg-red-100 text-red-800 border-red-200",
      borderClass: "bg-red-50/70 border-red-500",
    };
  }

  return {
    key: "DOSSIER_UPDATE",
    label: "Perfil do Aluno",
    actionLabel: "Abrir →",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    borderClass: "bg-amber-50/60 border-amber-500",
  };
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, loading: userLoading } = useAuth();
  const [filter, setFilter] = useState("ALL");
  const [showAll, setShowAll] = useState(false);

  const { data: statsData, refetch: refetchStats } = useQuery(GET_DASHBOARD_STATS, {
    fetchPolicy: "network-only",
  });

  const { data: notificationsData, refetch: refetchNotifications } = useQuery(GET_NOTIFICATIONS, {
    pollInterval: 60000,
    fetchPolicy: "network-only",
  });

  const [markAsRead] = useMutation(MARK_NOTIFICATION_AS_READ);

  const userType = user?.userType;
  const isTeacher = userType === "teacher";
  const canViewAllStudents = userType === "aee" || userType === "management";

  const buildTargetRoute = (notification) => {
    const studentId = extractNumericId(notification?.student?.id);
    const directSubjectId = extractNumericId(notification?.subject?.id);
    const teacherSubjectId = extractNumericId(notification?.teacherSubjectId);
    const classId =
      extractNumericId(notification?.classGroup?.id) ||
      extractNumericId(notification?.teacherClassGroupId);
    const docId = extractNumericId(notification?.document?.id);
    const obsId = extractNumericId(notification?.observation?.id);
    const forumTeacherId = extractNumericId(notification?.forumTeacherId);
    const type = notification?.notificationType;

    const chosenSubjectId = isTeacher
      ? directSubjectId || teacherSubjectId
      : directSubjectId;

    if (type === "FORUM_MESSAGE") {
      const params = new URLSearchParams();
      params.set("tab", "forum");
      if (obsId) params.set("obsId", obsId);
      if (forumTeacherId) params.set("teacherId", forumTeacherId);

      if (classId && chosenSubjectId) {
        return `/classes/${classId}/subject/${chosenSubjectId}?${params.toString()}`;
      }
      if (studentId) {
        return `/students/${studentId}/dossie?${params.toString()}`;
      }
      return null;
    }

    if (isTeacher && classId && chosenSubjectId) {
      const params = new URLSearchParams();
      if (type === "DOCUMENT_UPLOAD") {
        params.set("tab", "documents");
        if (docId) params.set("docId", docId);
      }
      const queryStr = params.toString();
      return `/classes/${classId}/subject/${chosenSubjectId}${queryStr ? `?${queryStr}` : ""}`;
    }

    if (studentId) {
      if (type === "DOCUMENT_UPLOAD" && docId) {
        return `/students/${studentId}/dossie?tab=documents&docId=${docId}`;
      }
      return `/students/${studentId}/dossie`;
    }

    return null;
  };

  const handleMarkAsRead = async (e, id) => {
    e.stopPropagation();
    try {
      await markAsRead({ variables: { id } });
      refetchNotifications();
      refetchStats();
    } catch (err) {
      console.error("Erro ao marcar notificação:", err);
    }
  };

  const handleOpenNotificationTarget = async (notification) => {
    const targetUrl = buildTargetRoute(notification);

    if (!notification.isRead) {
      try {
        await markAsRead({ variables: { id: notification.id } });
        refetchNotifications();
        refetchStats();
      } catch (err) {
        console.error("Erro ao marcar notificação como lida:", err);
      }
    }

    if (targetUrl) {
      navigate(targetUrl);
    }
  };

  const stats = useMemo(() => {
    const defaultStats = {
      totalStudents: 0,
      totalTeachers: 0,
      notificationsCount: 0,
      pendingPeis: 0,
      invisibleStudents: 0,
      studentsWithoutSubjectsCount: 0,
      totalSubjects: 0,
      totalClasses: 0,
      totalCourses: 0,
    };

    if (!statsData?.dashboardStats) return defaultStats;

    try {
      const parsed =
        typeof statsData.dashboardStats === "string"
          ? JSON.parse(statsData.dashboardStats)
          : statsData.dashboardStats;

      return {
        ...defaultStats,
        ...parsed,
      };
    } catch (e) {
      console.error("Erro no processamento das estatísticas:", e);
      return defaultStats;
    }
  }, [statsData]);

  const notifications = notificationsData?.myNotifications || [];

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      const meta = getNotificationMeta(n);
      if (filter === "UNREAD") return !n.isRead;
      if (filter === "DOSSIER_UPDATE") return meta.key === "DOSSIER_UPDATE";
      if (filter === "DOCUMENT_UPLOAD") return meta.key === "DOCUMENT_UPLOAD";
      if (filter === "FORUM_MESSAGE") return meta.key === "FORUM_MESSAGE";
      return true;
    });
  }, [notifications, filter]);

  const visibleNotifications = showAll
    ? filteredNotifications
    : filteredNotifications.slice(0, 6);

  if (userLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse uppercase tracking-widest">
        Sincronizando Dashboard...
      </div>
    );
  }

  const filterOptions = [
    { id: "ALL", label: `Todas (${notifications.length})` },
    { id: "UNREAD", label: `Não lidas (${notifications.filter((n) => !n.isRead).length})` },
    { id: "DOSSIER_UPDATE", label: "Perfil" },
    { id: "DOCUMENT_UPLOAD", label: "Documentos" },
    { id: "FORUM_MESSAGE", label: "Fórum" },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <NavBar user={user} />

      <div className="flex">
        <Sidebar user={user} />

        <main className="flex-1 p-6 md:p-10 max-w-7xl">
          {/* HEADER */}
          <header className="mb-10">
            <h1 className="text-3xl font-black text-slate-800 italic">
              Painel de Controle
            </h1>
            <p className="text-slate-500 font-medium">
              {user?.institution?.name} • Gestão de Inclusão
            </p>
          </header>

          {/* CARDS DE RESUMO */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-10">
            {isTeacher ? (
              <>
                <StatCard
                  title="Planos Pendentes"
                  value={stats.pendingPeis}
                  detail="Planos de acessibilidade sem preenchimento"
                  icon="⚠️"
                  color={stats.pendingPeis > 0 ? "red" : "emerald"}
                  onClick={() => navigate("/my-pending-students")}
                />
                <StatCard
                  title="Alunos Sem Acompanhamento"
                  value={stats.unmonitoredStudentsCount}
                  detail="Com disciplina: plano sem preenchimento e/ou sem IA > 15 dias"
                  icon="🧊"
                  color={stats.unmonitoredStudentsCount > 0 ? "amber" : "emerald"}
                  onClick={() => navigate("/unmonitored-students")}
                />
                <StatCard
                  title="Alertas"
                  value={stats.notificationsCount}
                  detail="Atualizações não lidas no mural"
                  icon="🔔"
                  color="blue"
                />
              </>
            ) : (
              <>
                <StatCard
                  title="Planos Sem Preenchimento"
                  value={stats.pendingPeis}
                  detail="Planos pendentes de todos os professores"
                  icon="📄"
                  color={stats.pendingPeis > 0 ? "red" : "emerald"}
                  onClick={
                    canViewAllStudents ? () => navigate("/my-pending-students") : undefined
                  }
                />
                <StatCard
                  title="Alunos Sem Acompanhamento"
                  value={stats.invisibleStudents}
                  detail="Com disciplina: plano pendente e/ou sem IA > 15 dias"
                  icon="🧊"
                  color={stats.invisibleStudents > 0 ? "amber" : "emerald"}
                  onClick={
                    canViewAllStudents ? () => navigate("/unmonitored-students") : undefined
                  }
                />
                <StatCard
                  title="Alunos Sem Disciplinas"
                  value={stats.studentsWithoutSubjectsCount}
                  detail="Turma sem disciplinas atribuídas (AEE e Gestão)"
                  icon="📭"
                  color={stats.studentsWithoutSubjectsCount > 0 ? "indigo" : "emerald"}
                  onClick={
                    canViewAllStudents ? () => navigate("/students-without-subjects") : undefined
                  }
                />
                <StatCard
                  title="Alertas Não Lidos"
                  value={stats.notificationsCount}
                  detail="Avisos do mural"
                  icon="🔔"
                  color="blue"
                />
              </>
            )}
          </div>

          {/* MURAL DE PENDÊNCIAS E ATUALIZAÇÕES */}
          <div className="bg-white p-6 md:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
              <h2 className="text-xl font-black text-slate-800 italic">
                Mural de Pendências e Atualizações
              </h2>

              <div className="flex flex-wrap gap-2">
                {filterOptions.map((opt) => {
                  const active = filter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setFilter(opt.id);
                        setShowAll(false);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-black transition-all border ${
                        active
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleNotifications.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-slate-400 font-bold italic">
                  Nenhuma movimentação encontrada para este filtro.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {visibleNotifications.map((n) => {
                    const meta = getNotificationMeta(n);
                    const targetUrl = buildTargetRoute(n);
                    const hasTarget = Boolean(targetUrl);

                    return (
                      <div
                        key={n.id}
                        role={hasTarget ? "button" : undefined}
                        tabIndex={hasTarget ? 0 : undefined}
                        onClick={hasTarget ? () => handleOpenNotificationTarget(n) : undefined}
                        onKeyDown={
                          hasTarget
                            ? (e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleOpenNotificationTarget(n);
                                }
                              }
                            : undefined
                        }
                        className={`p-4 rounded-2xl border-l-4 transition-all flex flex-col justify-between gap-3 ${
                          hasTarget
                            ? "hover:shadow-md hover:-translate-y-0.5 cursor-pointer"
                            : ""
                        } ${n.isRead ? "opacity-65 grayscale-[30%]" : ""} ${meta.borderClass}`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              {!n.isRead && (
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                                  Nova
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold text-slate-400">
                                {new Date(n.createdAt).toLocaleDateString()} •{" "}
                                {new Date(n.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>

                              {!n.isRead && (
                                <button
                                  type="button"
                                  onClick={(e) => handleMarkAsRead(e, n.id)}
                                  className="px-2 py-0.5 rounded-lg bg-white text-emerald-600 border border-emerald-200 text-[10px] font-black hover:bg-emerald-50 transition-colors"
                                  title="Marcar como lida"
                                >
                                  ✓ Lida
                                </button>
                              )}
                            </div>
                          </div>

                          <p
                            className={`text-sm font-bold leading-snug line-clamp-2 ${
                              n.isRead ? "text-slate-500" : "text-slate-800"
                            }`}
                          >
                            {n.message}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[11px] font-black shrink-0">
                              {n.student?.firstName?.[0] || "?"}
                            </div>
                            <span className="text-xs font-black text-slate-700 truncate">
                              {n.student?.firstName} {n.student?.lastName}
                            </span>
                            {n.subject?.name && (
                              <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/80 text-slate-600 truncate max-w-[140px]">
                                {n.subject.name}
                              </span>
                            )}
                          </div>

                          {hasTarget && (
                            <span className="text-[11px] font-black text-indigo-600 shrink-0">
                              {meta.actionLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredNotifications.length > 6 && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAll((prev) => !prev)}
                      className="px-4 py-2 rounded-xl text-xs font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                    >
                      {showAll
                        ? "Mostrar menos"
                        : `Ver todas (${filteredNotifications.length})`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

/* ================= COMPONENTE STATCARD ================= */

function StatCard({ title, value, detail, icon, color, onClick }) {
  const colors = {
    indigo: "text-indigo-600 bg-indigo-50 border-indigo-100",
    emerald: "text-emerald-600 bg-emerald-50 border-emerald-100",
    blue: "text-blue-600 bg-blue-50 border-blue-100",
    red: "text-red-600 bg-red-50 border-red-100",
    amber: "text-amber-600 bg-amber-50 border-amber-100",
  };

  const bgClasses = colors[color] ? colors[color].split(" ") : colors["indigo"].split(" ");
  const isClickable = typeof onClick === "function";

  return (
    <div
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`bg-white p-8 rounded-[2.5rem] border ${bgClasses[2]} shadow-sm transition-all ${
        isClickable ? "cursor-pointer hover:shadow-md hover:-translate-y-0.5" : ""
      }`}
    >
      <div
        className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-sm ${bgClasses[0]} ${bgClasses[1]}`}
      >
        {icon}
      </div>
      <p className="text-5xl font-black text-slate-800 tracking-tighter mb-1">
        {value}
      </p>
      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
        {title}
      </p>
      <p className="text-[10px] text-slate-400 font-bold italic mt-2">
        {detail}
      </p>
    </div>
  );
}