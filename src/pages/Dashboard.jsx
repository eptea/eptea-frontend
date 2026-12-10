import React, { useMemo } from "react";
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
      message
      changeLevel
      createdAt
      student {
        id
        firstName
        lastName
      }
      isRead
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

function getPendingBadge(message = "") {
  const lower = message.toLowerCase();

  if (lower.includes("pei") || lower.includes("plano") || lower.includes("acessibilidade")) {
    return {
      label: "Pendência: Plano / PEI",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  if (lower.includes("aee") || lower.includes("atendimento") || lower.includes("frequência")) {
    return {
      label: "Acompanhamento AEE",
      badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    };
  }
  if (lower.includes("documento") || lower.includes("laudo") || lower.includes("anexo")) {
    return {
      label: "Documento / Laudo",
      badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    };
  }
  if (lower.includes("observação") || lower.includes("crise") || lower.includes("alerta")) {
    return {
      label: "Alerta Pedagógico",
      badgeClass: "bg-red-100 text-red-800 border-red-200",
    };
  }

  return {
    label: "Atualização do Aluno",
    badgeClass: "bg-slate-200 text-slate-700 border-slate-300",
  };
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, loading: userLoading } = useAuth();

  const { data: statsData, refetch: refetchStats } = useQuery(GET_DASHBOARD_STATS, {
    fetchPolicy: "network-only",
  });

  const { data: notificationsData, refetch: refetchNotifications } = useQuery(GET_NOTIFICATIONS, {
    pollInterval: 60000,
    fetchPolicy: "network-only",
  });

  const [markAsRead] = useMutation(MARK_NOTIFICATION_AS_READ);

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
    const studentId = extractNumericId(notification?.student?.id);

    if (!notification.isRead) {
      try {
        await markAsRead({ variables: { id: notification.id } });
        refetchNotifications();
        refetchStats();
      } catch (err) {
        console.error("Erro ao marcar notificação como lida:", err);
      }
    }

    if (studentId) {
      navigate(`/students/${studentId}/dossie`);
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
  const userType = user?.userType;
  const isTeacher = userType === "teacher";
  const canViewAllStudents = userType === "aee" || userType === "management";

  if (userLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse uppercase tracking-widest">
        Sincronizando Dashboard...
      </div>
    );
  }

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
          <div className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-black text-slate-800 italic text-center md:text-left">
                Mural de Pendências e Atualizações
              </h2>
            </div>

            {notifications.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-slate-400 font-bold italic">
                  Nenhuma movimentação pedagógica recente.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notifications.map((n) => {
                  const badge = getPendingBadge(n.message);
                  const studentId = extractNumericId(n?.student?.id);
                  const hasTarget = Boolean(studentId);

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
                      className={`p-5 rounded-[2rem] border-l-8 transition-all relative ${
                        hasTarget ? "hover:shadow-md hover:-translate-y-0.5 cursor-pointer" : ""
                      } ${n.isRead ? "opacity-65 grayscale-[40%]" : ""} ${
                        n.changeLevel === "HIGH"
                          ? "bg-red-50 border-red-500 shadow-red-50"
                          : n.changeLevel === "MEDIUM"
                          ? "bg-amber-50 border-amber-500 shadow-amber-50"
                          : "bg-slate-50 border-slate-300"
                      }`}
                    >
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={(e) => handleMarkAsRead(e, n.id)}
                          className="absolute bottom-5 right-5 w-8 h-8 flex items-center justify-center bg-white rounded-full text-emerald-500 shadow hover:bg-emerald-50 hover:scale-110 transition-all z-10"
                          title="Marcar como visto"
                        >
                          ✔️
                        </button>
                      )}

                      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${badge.badgeClass}`}
                        >
                          {badge.label}
                        </span>

                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-tighter">
                          {new Date(n.createdAt).toLocaleDateString()} •{" "}
                          {new Date(n.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <p
                        className={`text-sm font-bold leading-tight mb-4 ${
                          n.isRead ? "text-slate-500" : "text-slate-700"
                        }`}
                      >
                        {n.message}
                      </p>

                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 bg-white/60 p-2 rounded-xl w-fit pr-4">
                          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-black">
                            {n.student?.firstName?.[0] || "?"}
                          </div>
                          <span className="text-xs font-black text-slate-600 uppercase">
                            {n.student?.firstName} {n.student?.lastName}
                          </span>
                        </div>

                        {hasTarget && (
                          <span className="text-[11px] font-black text-indigo-600 uppercase tracking-wider mr-9">
                            Abrir →
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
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