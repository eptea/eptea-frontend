import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, gql } from "@apollo/client";
import NavBar from "../../layouts/Navbar";
import Sidebar from "../../layouts/Sidebar";
import { useAuth } from "../../context/AuthContext";

const GET_PENDING_PLAN_STUDENTS_DATA = gql`
  query GetPendingPlanStudentsData(
    $courseId: ID
    $classGroupId: ID
    $teacherId: ID
    $includeTeachers: Boolean!
  ) {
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
      teachingassignmentSet {
        id
        subject {
          id
          name
        }
        teacher {
          id
          firstName
          lastName
          username
        }
      }
    }
    usersByInstitution @include(if: $includeTeachers) {
      id
      firstName
      lastName
      username
      userType
      isActive
    }
    pendingPlanStudents(
      courseId: $courseId
      classGroupId: $classGroupId
      teacherId: $teacherId
    ) {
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

export default function TeacherPendingStudents() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const isAeeOrManagement =
    user?.userType === "aee" || user?.userType === "management" || Boolean(user?.isSuperuser);

  const [filterCourseId, setFilterCourseId] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [filterTeacherId, setFilterTeacherId] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");

  const { data, loading, error } = useQuery(GET_PENDING_PLAN_STUDENTS_DATA, {
    variables: {
      courseId: filterCourseId || null,
      classGroupId: filterClassId || null,
      teacherId: isAeeOrManagement ? filterTeacherId || null : null,
      includeTeachers: isAeeOrManagement,
    },
    fetchPolicy: "network-only",
  });

  const teachersList = useMemo(() => {
    return (data?.usersByInstitution || [])
      .filter((u) => u.userType === "teacher" && u.isActive !== false)
      .sort((a, b) =>
        `${a.firstName || ""} ${a.lastName || ""}`.localeCompare(
          `${b.firstName || ""} ${b.lastName || ""}`
        )
      );
  }, [data]);

  const availableClassesForFilter = useMemo(() => {
    const classes = data?.myClasses || [];
    if (!filterCourseId) return classes;
    return classes.filter((c) => c.course?.id === filterCourseId);
  }, [data, filterCourseId]);

  const subjectsByClassId = useMemo(() => {
    const map = new Map();
    for (const cls of data?.myClasses || []) {
      const cId = extractNumericId(cls.id);
      const list = [];
      for (const a of cls.teachingassignmentSet || []) {
        if (!a?.subject) continue;
        if (isAeeOrManagement && filterTeacherId && a.teacher?.id !== filterTeacherId) {
          continue;
        }
        list.push({
          id: extractNumericId(a.subject.id),
          name: a.subject.name,
          classId: cId,
        });
      }
      map.set(cId, list);
    }
    return map;
  }, [data, isAeeOrManagement, filterTeacherId]);

  const filteredAndSortedStudents = useMemo(() => {
    const list = (data?.pendingPlanStudents || []).filter((u) => u.isActive !== false);
    return [...list]
      .map((s) => {
        const classId = extractNumericId(s.classGroup?.id);
        return {
          ...s,
          numericId: extractNumericId(s.id),
          subjects: subjectsByClassId.get(classId) || [],
        };
      })
      .sort((a, b) => {
        const nameA = (a.firstName || a.username).toLowerCase();
        const nameB = (b.firstName || b.username).toLowerCase();
        return sortOrder === "asc" ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      });
  }, [data, subjectsByClassId, sortOrder]);

  const handleOpenSubjectDossie = (studentNumericId, sub) => {
    navigate(`/classes/${sub.classId}/subject/${sub.id}`, {
      state: { studentId: studentNumericId },
    });
  };

  if (loading || authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse text-xl">
        EPTEA: CARREGANDO...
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
              <h2 className="text-4xl font-black text-slate-800 italic tracking-tight">
                {isAeeOrManagement
                  ? "Planos Sem Preenchimento"
                  : "Alunos com Planos Pendentes"}
              </h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                {filteredAndSortedStudents.length} aluno(s) com plano sem preenchimento no filtro atual
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="bg-slate-200 text-slate-700 px-6 py-4 rounded-2xl font-bold hover:bg-slate-300 transition-colors cursor-pointer"
            >
              ← Voltar ao Painel
            </button>
          </div>

          <div
            className={`bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 mb-8 grid grid-cols-1 ${
              isAeeOrManagement ? "md:grid-cols-5" : "md:grid-cols-4"
            } gap-4 items-end`}
          >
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

            {isAeeOrManagement && (
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase ml-2">
                  3. Docente
                </label>
                <select
                  value={filterTeacherId}
                  onChange={(e) => setFilterTeacherId(e.target.value)}
                  className="w-full p-3 bg-slate-50 border-none rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Todos os docentes</option>
                  {teachersList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.firstName ? `${t.firstName} ${t.lastName}` : t.username}
                    </option>
                  ))}
                </select>
              </div>
            )}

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
                setFilterTeacherId("");
              }}
              className="p-3 text-[10px] font-black uppercase text-indigo-600 cursor-pointer"
            >
              Limpar Tudo
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredAndSortedStudents.map((s) => {
              const badge = getAdaptationBadge(s.teaProfile?.adaptationLevel);
              return (
                <div
                  key={s.id}
                  className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden relative flex flex-col justify-between"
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

                    <div className="mb-5 relative z-10">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border ${badge.bg}`}
                      >
                        ⚡ Adaptação: {badge.label}
                      </span>
                    </div>

                    <div className="relative z-10">
                      <p className="text-[10px] font-black uppercase tracking-wider text-rose-700 mb-2">
                        Disciplinas com plano sem preenchimento:
                      </p>
                      {s.subjects.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {s.subjects.map((sub, idx) => (
                            <button
                              key={`${sub.classId}-${sub.id}-${idx}`}
                              type="button"
                              onClick={() => handleOpenSubjectDossie(s.numericId, sub)}
                              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-indigo-600 text-rose-900 hover:text-white border border-rose-200/80 hover:border-indigo-600 text-[10px] font-black uppercase transition-colors cursor-pointer"
                            >
                              {sub.name} →
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] font-bold text-slate-400 italic">
                          Nenhuma disciplina pendente listada.
                        </p>
                      )}
                    </div>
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