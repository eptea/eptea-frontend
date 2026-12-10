import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, gql } from "@apollo/client";
import NavBar from "../../layouts/Navbar";
import Sidebar from "../../layouts/Sidebar";
import { useAuth } from "../../context/AuthContext";

const GET_TEACHER_CLASSES_AND_STUDENTS = gql`
  query TeacherPendingStudents {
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
      }
      students {
        id
        firstName
        lastName
        username
        profileImage
        teaProfile {
          adaptationLevel
          certificationType
        }
      }
    }
  }
`;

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
  const { user, loading: userLoading } = useAuth();
  const [search, setSearch] = useState("");

  const { data, loading, error } = useQuery(GET_TEACHER_CLASSES_AND_STUDENTS, {
    fetchPolicy: "network-only",
  });

  const rows = useMemo(() => {
    const classes = data?.myClasses || [];
    const map = new Map();

    for (const cls of classes) {
      const subjects = (cls.teachingassignmentSet || [])
        .map((a) => a.subject)
        .filter(Boolean);

      for (const st of cls.students || []) {
        const numericId = extractNumericId(st.id);
        const existing = map.get(numericId);

        if (!existing) {
          map.set(numericId, {
            id: numericId,
            firstName: st.firstName || "",
            lastName: st.lastName || "",
            username: st.username || "",
            profileImage: st.profileImage || null,
            adaptationLevel: st.teaProfile?.adaptationLevel || null,
            certificationType: st.teaProfile?.certificationType || null,
            classes: [cls.name],
            subjects: subjects.map((s) => ({
              id: extractNumericId(s.id),
              name: s.name,
              classId: extractNumericId(cls.id),
            })),
          });
        } else {
          if (!existing.classes.includes(cls.name)) {
            existing.classes.push(cls.name);
          }
          for (const s of subjects) {
            const sId = extractNumericId(s.id);
            if (!existing.subjects.some((item) => item.id === sId && item.classId === extractNumericId(cls.id))) {
              existing.subjects.push({
                id: sId,
                name: s.name,
                classId: extractNumericId(cls.id),
              });
            }
          }
        }
      }
    }

    return Array.from(map.values()).filter((item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const fullName = `${item.firstName} ${item.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        item.username.toLowerCase().includes(q) ||
        item.classes.some((c) => c.toLowerCase().includes(q)) ||
        item.subjects.some((sub) => sub.name.toLowerCase().includes(q))
      );
    });
  }, [data, search]);

  if (userLoading || loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse uppercase tracking-widest">
        Carregando alunos das suas disciplinas...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <NavBar user={user} />

      <div className="flex">
        <Sidebar user={user} />

        <main className="flex-1 p-6 md:p-10 max-w-7xl">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black text-slate-800 italic">
                Alunos das Minhas Disciplinas
              </h1>
              <p className="text-slate-500 font-medium">
                Acompanhamento e preenchimento de planos nas turmas/disciplinas atribuídas a você
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              ← Voltar ao Painel
            </button>
          </header>

          {/* Busca */}
          <div className="mb-6">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar aluno, matrícula, turma ou disciplina..."
              className="w-full md:w-96 px-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {error && (
            <div className="p-6 rounded-3xl bg-red-50 border border-red-200 text-red-700 font-bold text-sm mb-6">
              Erro ao carregar alunos: {error.message}
            </div>
          )}

          {rows.length === 0 ? (
            <div className="bg-white p-12 rounded-[2.5rem] border border-slate-100 text-center">
              <p className="text-slate-400 font-bold italic">
                Nenhum aluno encontrado nas disciplinas vinculadas ao seu perfil.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {rows.map((student) => (
                <div
                  key={student.id}
                  className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      {student.profileImage ? (
                        <img
                          src={student.profileImage}
                          alt={`${student.firstName} ${student.lastName}`}
                          className="w-12 h-12 rounded-2xl object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-base">
                          {student.firstName?.[0] || student.username?.[0] || "A"}
                        </div>
                      )}

                      <div>
                        <h2 className="font-black text-slate-800 leading-tight">
                          {student.firstName} {student.lastName}
                        </h2>
                        <p className="text-xs font-bold text-slate-400">
                          Matrícula: {student.username}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {student.classes.map((clsName) => (
                        <span
                          key={clsName}
                          className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700"
                        >
                          Turma: {clsName}
                        </span>
                      ))}
                      {student.adaptationLevel && (
                        <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                          Adaptação: {student.adaptationLevel}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Suas Disciplinas na Turma
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {student.subjects.map((sub, idx) => (
                          <button
                            key={`${sub.classId}-${sub.id}-${idx}`}
                            type="button"
                            onClick={() =>
                              navigate(`/classes/${sub.classId}/subject/${sub.id}`)
                            }
                            className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                          >
                            {sub.name} →
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => navigate(`/students/${student.id}/dossie`)}
                      className="px-4 py-2 rounded-xl text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer"
                    >
                      Abrir Dossiê
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}