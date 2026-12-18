import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, gql } from "@apollo/client";
import NavBar from "../../layouts/Navbar";
import Sidebar from "../../layouts/Sidebar";
import { useAuth } from "../../context/AuthContext";

const GET_STUDENTS_WITHOUT_SUBJECTS = gql`
  query GetStudentsWithoutSubjects($courseId: ID, $classGroupId: ID) {
    myCourses {
      id
      name
    }
    myClasses {
      id
      name
      course {
        id
        name
      }
    }
    studentsWithoutSubjects(courseId: $courseId, classGroupId: $classGroupId) {
      id
      firstName
      lastName
      username
      profileImage
      isActive
      classGroup {
        id
        name
        course {
          id
          name
        }
      }
      teaProfile {
        adaptationLevel
      }
    }
  }
`;

const getAdaptationBadge = (level) => {
  switch (level) {
    case "LOW":
      return {
        label: "Baixo Porte",
        bg: "bg-emerald-50 text-emerald-600 border-emerald-200",
      };
    case "MEDIUM":
      return {
        label: "Médio Porte",
        bg: "bg-amber-50 text-amber-600 border-amber-200",
      };
    case "HIGH":
      return {
        label: "Grande Porte",
        bg: "bg-red-50 text-red-600 border-red-200",
      };
    default:
      return {
        label: "Não Definido",
        bg: "bg-slate-50 text-slate-400 border-slate-200",
      };
  }
};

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

export default function StudentsWithoutSubjects() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const canAccess =
    user?.userType === "aee" || user?.userType === "management" || Boolean(user?.isSuperuser);

  const [filterCourseId, setFilterCourseId] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");

  const { data, loading, error } = useQuery(GET_STUDENTS_WITHOUT_SUBJECTS, {
    skip: !authLoading && !canAccess,
    variables: {
      courseId: filterCourseId || null,
      classGroupId: filterClassId || null,
    },
    fetchPolicy: "network-only",
  });

  const availableClassesForFilter = useMemo(() => {
    const classes = data?.myClasses || [];
    if (!filterCourseId) return classes;
    return classes.filter((c) => c.course?.id === filterCourseId);
  }, [data, filterCourseId]);

  const filteredAndSortedStudents = useMemo(() => {
    const list = (data?.studentsWithoutSubjects || []).filter(
      (s) => s && s.isActive !== false
    );

    return [...list]
      .map((s) => ({
        ...s,
        numericId: extractNumericId(s.id),
      }))
      .sort((a, b) => {
        const nameA = (a.firstName || a.username).toLowerCase();
        const nameB = (b.firstName || b.username).toLowerCase();
        return sortOrder === "asc" ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      });
  }, [data, sortOrder]);

  if (loading || authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse text-xl">
        EPTEA: CARREGANDO...
      </div>
    );
  }

  if (!canAccess) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 text-center max-w-md">
          <p className="text-slate-700 font-black mb-4">
            Acesso restrito a AEE e Gestão.
          </p>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold cursor-pointer"
          >
            Voltar ao Painel
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return <p className="p-20 text-center text-red-500 font-bold">Erro: {error.message}</p>;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <NavBar user={user} />
      <div className="flex">
        <Sidebar user={user} />
        <main className="flex-1 p-6 md:p-10 max-w-7xl">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
            <div>
              <h2 data-tour="page-header" className="text-4xl font-black text-slate-800 italic tracking-tight">
                Alunos Sem Disciplinas
              </h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                {filteredAndSortedStudents.length} aluno(s) sem disciplinas vinculadas à turma
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                data-tour="primary-action" onClick={() => navigate("/manage-assignments")}
                className="bg-indigo-600 text-white px-5 py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                Gerenciar Atribuições →
              </button>
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="bg-slate-200 text-slate-700 px-6 py-4 rounded-2xl font-bold hover:bg-slate-300 transition-colors cursor-pointer"
              >
                ← Voltar ao Painel
              </button>
            </div>
          </div>

          <div data-tour="filters" className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 mb-8 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase ml-2">
                1. Curso
              </label>
              <select
                value={filterCourseId}
                onChange={(e) => {
                  setFilterCourseId(e.target.value);
                  setFilterClassId("");
                }}
                className="w-full p-3 bg-slate-50 border-none rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Todos</option>
                {(data?.myCourses || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase ml-2">
                2. Turma
              </label>
              <select
                value={filterClassId}
                onChange={(e) => setFilterClassId(e.target.value)}
                className="w-full p-3 bg-slate-50 border-none rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Todas</option>
                {availableClassesForFilter.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase ml-2">
                Ordem
              </label>
              <button
                type="button"
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="w-full p-3 bg-slate-50 rounded-xl font-bold text-slate-700 flex justify-between px-4 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {sortOrder === "asc" ? "A → Z" : "Z → A"}{" "}
                <span>{sortOrder === "asc" ? "🔼" : "🔽"}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setFilterCourseId("");
                setFilterClassId("");
              }}
              className="p-3 text-[10px] font-black uppercase text-indigo-600 cursor-pointer"
            >
              Limpar Tudo
            </button>
          </div>

          <div data-tour="list" className="grid grid-cols-1 md:grid-cols-3 gap-6 scroll-mt-24">
            {filteredAndSortedStudents.map((s) => {
              const badge = getAdaptationBadge(s.teaProfile?.adaptationLevel);
              return (
                <div
                  key={s.id}
                  onClick={() => navigate(`/students/${s.numericId}/dossie`)}
                  className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group overflow-hidden relative flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-5 mb-6 relative z-10">
                      {s.profileImage ? (
                        <img
                          src={s.profileImage}
                          className="w-20 h-20 rounded-[1.8rem] object-cover border-4 border-slate-50 shadow-sm"
                          alt="Perfil"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-[1.8rem] bg-indigo-50 flex items-center justify-center text-3xl font-black text-indigo-300">
                          {s.firstName?.charAt(0) || "🎓"}
                        </div>
                      )}
                      <div className="overflow-hidden">
                        <h3 className="font-black text-xl text-slate-800 truncate leading-tight">
                          {s.firstName ? `${s.firstName} ${s.lastName}` : s.username}
                        </h3>
                        <div className="flex flex-col mt-1">
                          <span className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">
                            {s.classGroup?.course?.name || "S/ Curso"}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase">
                            {s.classGroup?.name || "S/ Turma"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mb-4 relative z-10">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border ${badge.bg}`}
                      >
                        ⚡ Adaptação: {badge.label}
                      </span>
                    </div>

                    <p className="text-[11px] font-bold text-slate-500 relative z-10">
                      Nenhuma disciplina atribuída à turma deste aluno.
                    </p>
                  </div>

                  <div className="absolute -right-4 -bottom-4 text-8xl opacity-[0.03] font-black italic -rotate-12 select-none group-hover:scale-110 transition-transform">
                    TEA
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
}