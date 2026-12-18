import React, { useEffect, useMemo, useState } from "react";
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
      actionLabel: "Ver →",
      badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
      borderClass: "bg-purple-50/60 border-purple-500",
    };
  }

  if (type === "FORUM_MESSAGE" || lower.includes("fórum") || lower.includes("forum")) {
    return {
      key: "FORUM_MESSAGE",
      label: "Fórum",
      actionLabel: "Abrir →",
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
    label: "Perfil",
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
    nextFetchPolicy: "cache-and-network",
  });

  const { data: notificationsData, refetch: refetchNotifications } = useQuery(GET_NOTIFICATIONS, {
    pollInterval: 60000,
    fetchPolicy: "network-only",
    nextFetchPolicy: "cache-and-network",
  });

  const [markAsRead] = useMutation(MARK_NOTIFICATION_AS_READ);

  useEffect(() => {
    if (!userLoading && user?.id) {
      refetchStats();
      refetchNotifications();
    }
  }, [userLoading, user?.id, refetchStats, refetchNotifications]);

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
      unmonitoredStudentsCount: 0,
      studentsWithoutSubjectsCount: 0,
      totalSubjects: 0,
      totalClasses: 0,
      totalCourses: 0,
      studentsPerCourse: [],
      teacherBreakdown: [],
      classBreakdown: [],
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
        studentsPerCourse: Array.isArray(parsed?.studentsPerCourse)
          ? parsed.studentsPerCourse
          : [],
        teacherBreakdown: Array.isArray(parsed?.teacherBreakdown)
          ? parsed.teacherBreakdown
          : [],
        classBreakdown: Array.isArray(parsed?.classBreakdown)
          ? parsed.classBreakdown
          : [],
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
    : filteredNotifications.slice(0, 4);

  if (userLoading || !user) {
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
    { id: "DOCUMENT_UPLOAD", label: "Docs" },
    { id: "FORUM_MESSAGE", label: "Fórum" },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <NavBar user={user} />

      <div className="flex">
        <Sidebar user={user} />

        <main className="flex-1 p-6 md:p-10 max-w-7xl">
          {/* HEADER */}
          <header className="mb-8">
            <h1 className="text-3xl font-black text-slate-800 italic">
              Painel de Controle
            </h1>
            <p className="text-slate-500 font-medium">
              {user?.institution?.name} • Gestão de Inclusão
            </p>
          </header>

          {/* CARDS DE RESUMO */}
          {isTeacher ? (
            <div data-tour="dash-cards" className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 scroll-mt-24">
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
            </div>
          ) : (
            <div data-tour="dash-cards" className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 scroll-mt-24">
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
            </div>
          )}

          {/* CARD RETANGULAR DE ALERTAS E NOTIFICAÇÕES */}
          <section data-tour="dash-alerts" className="bg-white p-6 md:p-7 rounded-[2.5rem] shadow-sm border border-blue-100 mb-8 scroll-mt-24">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl shrink-0">
                  🔔
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-xl font-black text-slate-800 italic">
                      {isTeacher ? "Alertas" : "Alertas Não Lidos"}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-600 text-white">
                      {stats.notificationsCount} não {stats.notificationsCount === 1 ? "lido" : "lidos"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-bold">
                    Atualizações recentes de perfil, documentos e fórum
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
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
              <div className="py-10 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                <p className="text-slate-400 font-bold italic text-sm">
                  Nenhuma movimentação encontrada para este filtro.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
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
                        className={`p-3.5 rounded-2xl border-l-4 transition-all flex flex-col justify-between gap-2.5 ${
                          hasTarget
                            ? "hover:shadow-md hover:-translate-y-0.5 cursor-pointer"
                            : ""
                        } ${n.isRead ? "opacity-65 grayscale-[30%]" : ""} ${meta.borderClass}`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              {!n.isRead && (
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                                  Nova
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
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
                            className={`text-xs sm:text-sm font-bold leading-snug line-clamp-2 ${
                              n.isRead ? "text-slate-500" : "text-slate-800"
                            }`}
                          >
                            {n.message}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                              {n.student?.firstName?.[0] || "?"}
                            </div>
                            <span className="text-xs font-black text-slate-700 truncate">
                              {n.student?.firstName} {n.student?.lastName}
                            </span>
                            {n.subject?.name && (
                              <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/80 text-slate-600 truncate max-w-[130px]">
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

                {filteredNotifications.length > 4 && (
                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAll((prev) => !prev)}
                      className="px-4 py-1.5 rounded-xl text-xs font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                    >
                      {showAll
                        ? "Mostrar menos"
                        : `Ver todas (${filteredNotifications.length})`}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* GRÁFICO DE INFORMAÇÕES GERAIS COM FILTROS POR PERFIL */}
          <div data-tour="dash-overview" className="scroll-mt-24">
            <DashboardOverviewChart stats={stats} isTeacher={isTeacher} />
          </div>
        </main>
      </div>
    </div>
  );
}

/* ================= GRÁFICO GERAL COM FILTROS POR PERFIL ================= */

function DashboardOverviewChart({ stats, isTeacher }) {
  const [teacherClassFilter, setTeacherClassFilter] = useState("ALL");
  const [teacherSubjectFilter, setTeacherSubjectFilter] = useState("ALL");
  const [teacherMetric, setTeacherMetric] = useState("unmonitoredStudents");

  const [aeeGroupBy, setAeeGroupBy] = useState("course");
  const [aeeCourseFilter, setAeeCourseFilter] = useState("ALL");
  const [aeeMetric, setAeeMetric] = useState("totalStudents");

  if (isTeacher) {
    const breakdown = stats.teacherBreakdown || [];

    const classOptions = useMemo(() => {
      const map = new Map();
      breakdown.forEach((item) => {
        if (item.classId != null && !map.has(String(item.classId))) {
          map.set(String(item.classId), item.className || `Turma ${item.classId}`);
        }
      });
      return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    }, [breakdown]);

    const subjectOptions = useMemo(() => {
      const map = new Map();
      breakdown.forEach((item) => {
        if (
          teacherClassFilter !== "ALL" &&
          String(item.classId) !== String(teacherClassFilter)
        ) {
          return;
        }
        if (item.subjectId != null && !map.has(String(item.subjectId))) {
          map.set(
            String(item.subjectId),
            item.subjectName || `Disciplina ${item.subjectId}`
          );
        }
      });
      return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    }, [breakdown, teacherClassFilter]);

    const filteredItems = useMemo(() => {
      return breakdown.filter((item) => {
        if (
          teacherClassFilter !== "ALL" &&
          String(item.classId) !== String(teacherClassFilter)
        ) {
          return false;
        }
        if (
          teacherSubjectFilter !== "ALL" &&
          String(item.subjectId) !== String(teacherSubjectFilter)
        ) {
          return false;
        }
        return true;
      });
    }, [breakdown, teacherClassFilter, teacherSubjectFilter]);

    const metricMeta = {
      unmonitoredStudents: {
        label: "Sem acompanhamento",
        barClass: "bg-amber-500",
        badgeClass: "bg-amber-50 text-amber-700",
      },
      pendingPeis: {
        label: "Planos pendentes",
        barClass: "bg-rose-500",
        badgeClass: "bg-rose-50 text-rose-700",
      },
      totalStudents: {
        label: "Alunos na turma",
        barClass: "bg-indigo-600",
        badgeClass: "bg-indigo-50 text-indigo-700",
      },
    };

    const currentMetric = metricMeta[teacherMetric] || metricMeta.unmonitoredStudents;
    const maxVal = Math.max(
      ...filteredItems.map((i) => Number(i[teacherMetric] || 0)),
      1
    );

    return (
      <section className="bg-white p-6 md:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-black text-slate-800 italic">
              Panorama das Suas Disciplinas e Turmas
            </h2>
            <p className="text-xs text-slate-400 font-bold">
              Filtre por turma, disciplina ou indicador para acompanhar suas pendências
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={teacherClassFilter}
              onChange={(e) => {
                setTeacherClassFilter(e.target.value);
                setTeacherSubjectFilter("ALL");
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">Todas as turmas</option>
              {classOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={teacherSubjectFilter}
              onChange={(e) => setTeacherSubjectFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">Todas as disciplinas</option>
              {subjectOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="flex rounded-xl bg-slate-100 p-1">
              {[
                { id: "unmonitoredStudents", label: "Sem acomp." },
                { id: "pendingPeis", label: "Planos pend." },
                { id: "totalStudents", label: "Alunos" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTeacherMetric(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                    teacherMetric === m.id
                      ? "bg-white text-indigo-600 shadow-xs"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="py-10 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
            <p className="text-slate-400 font-bold italic text-sm">
              Nenhuma turma ou disciplina encontrada para os filtros selecionados.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map((item) => {
              const val = Number(item[teacherMetric] || 0);
              const pct = Math.min(Math.round((val / maxVal) * 100), 100);

              return (
                <div key={item.assignmentKey} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-700 truncate block">
                        {item.label}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">
                        {item.totalStudents} alunos • {item.pendingPeis} planos pendentes •{" "}
                        {item.unmonitoredStudents} sem acompanhamento
                      </span>
                    </div>
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-full shrink-0 ${currentMetric.badgeClass}`}
                    >
                      {val} {currentMetric.label.toLowerCase()}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${currentMetric.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // Perfil AEE / Gestão com filtros por agrupamento (Curso / Turma), curso e métrica
  const courseList = stats.studentsPerCourse || [];
  const classList = stats.classBreakdown || [];

  const aeeMetricConfig = {
    totalStudents: {
      label: "alunos",
      barClass: "bg-indigo-600",
      badgeClass: "bg-indigo-50 text-indigo-700",
    },
    pendingPeis: {
      label: "planos pendentes",
      barClass: "bg-rose-500",
      badgeClass: "bg-rose-50 text-rose-700",
    },
    unmonitoredStudents: {
      label: "sem acompanhamento",
      barClass: "bg-amber-500",
      badgeClass: "bg-amber-50 text-amber-700",
    },
    withoutSubjects: {
      label: "sem disciplinas",
      barClass: "bg-purple-600",
      badgeClass: "bg-purple-50 text-purple-700",
    },
  };

  const activeMetric = aeeMetricConfig[aeeMetric] || aeeMetricConfig.totalStudents;

  const chartRows = useMemo(() => {
    if (aeeGroupBy === "course") {
      return courseList
        .filter((c) => {
          if (aeeCourseFilter === "ALL") return true;
          return String(c.id) === String(aeeCourseFilter);
        })
        .map((c, idx) => {
          const matchingClasses = classList.filter(
            (cl) => String(cl.courseId) === String(c.id)
          );
          const pendingSum = matchingClasses.reduce(
            (acc, cl) => acc + Number(cl.pendingPeis || 0),
            0
          );
          const unmonitoredSum = matchingClasses.reduce(
            (acc, cl) => acc + Number(cl.unmonitoredStudents || 0),
            0
          );
          const withoutSubSum = matchingClasses.reduce(
            (acc, cl) => acc + Number(cl.withoutSubjects || 0),
            0
          );

          const valuesByMetric = {
            totalStudents: Number(c.value || 0),
            pendingPeis: pendingSum,
            unmonitoredStudents: unmonitoredSum,
            withoutSubjects: withoutSubSum,
          };

          return {
            key: `course-${c.id ?? idx}`,
            label: c.label || "Sem curso",
            subtitle: `${matchingClasses.length} ${matchingClasses.length === 1 ? "turma" : "turmas"} • ${Number(c.value || 0)} alunos`,
            value: valuesByMetric[aeeMetric] ?? Number(c.value || 0),
          };
        });
    }

    return classList
      .filter((cl) => {
        if (aeeCourseFilter === "ALL") return true;
        return String(cl.courseId) === String(aeeCourseFilter);
      })
      .map((cl) => ({
        key: `class-${cl.classId}`,
        label: `${cl.className} • ${cl.courseName}`,
        subtitle: `${cl.totalStudents} alunos • ${cl.pendingPeis} planos pendentes • ${cl.unmonitoredStudents} sem acomp.`,
        value: Number(cl[aeeMetric] || 0),
      }));
  }, [aeeGroupBy, aeeCourseFilter, aeeMetric, courseList, classList]);

  const maxRowValue = Math.max(
    ...chartRows.map((r) => Number(r.value || 0)),
    1
  );

  return (
    <section className="bg-white p-6 md:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-black text-slate-800 italic">
            Panorama Institucional de Inclusão
          </h2>
          <p className="text-xs text-slate-400 font-bold">
            {stats.totalStudents || 0} alunos ativos • {stats.totalTeachers || 0} professores • Filtre por curso, turma ou indicador
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1">
            {[
              { id: "course", label: "Por Curso" },
              { id: "class", label: "Por Turma" },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setAeeGroupBy(g.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                  aeeGroupBy === g.id
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <select
            value={aeeCourseFilter}
            onChange={(e) => setAeeCourseFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">Todos os cursos</option>
            {courseList.map((c, idx) => (
              <option key={c.id ?? idx} value={c.id ?? ""}>
                {c.label || "Sem curso"}
              </option>
            ))}
          </select>

          <select
            value={aeeMetric}
            onChange={(e) => setAeeMetric(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="totalStudents">Total de alunos</option>
            <option value="unmonitoredStudents">Sem acompanhamento</option>
            <option value="pendingPeis">Planos pendentes</option>
            {aeeGroupBy === "class" && (
              <option value="withoutSubjects">Turmas sem disciplinas</option>
            )}
          </select>
        </div>
      </div>

      {chartRows.length === 0 ? (
        <div className="py-10 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
          <p className="text-slate-400 font-bold italic text-sm">
            Nenhum dado encontrado para os filtros selecionados.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {chartRows.map((row) => {
            const val = Number(row.value || 0);
            const pct = Math.min(Math.round((val / maxRowValue) * 100), 100);

            return (
              <div key={row.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-slate-700 truncate block">
                      {row.label}
                    </span>
                    {row.subtitle && (
                      <span className="text-[11px] font-bold text-slate-400">
                        {row.subtitle}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-xs font-black px-2.5 py-0.5 rounded-full shrink-0 ${activeMetric.badgeClass}`}
                  >
                    {val} {activeMetric.label}
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${activeMetric.barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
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