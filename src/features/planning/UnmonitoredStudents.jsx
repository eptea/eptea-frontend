import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, gql } from "@apollo/client";
import NavBar from "../../layouts/Navbar";
import Sidebar from "../../layouts/Sidebar";
import { useAuth } from "../../context/AuthContext";

const GET_UNMONITORED_STUDENTS = gql`
  query UnmonitoredStudents {
    unmonitoredStudents {
      id
      firstName
      lastName
      username
      profileImage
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
        certificationType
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

export default function UnmonitoredStudents() {
  const navigate = useNavigate();
  const { user, loading: userLoading } = useAuth();
  const [search, setSearch] = useState("");

  const { data, loading, error } = useQuery(GET_UNMONITORED_STUDENTS, {
    fetchPolicy: "network-only",
  });

  const students = useMemo(() => {
    const list = data?.unmonitoredStudents || [];
    return list
      .map((st) => ({
        id: extractNumericId(st.id),
        firstName: st.firstName || "",
        lastName: st.lastName || "",
        username: st.username || "",
        profileImage: st.profileImage || null,
        className: st.classGroup?.name || "Sem turma",
        courseName: st.classGroup?.course?.name || null,
        adaptationLevel: st.teaProfile?.adaptationLevel || null,
        certificationType: st.teaProfile?.certificationType || null,
      }))
      .filter((item) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        const fullName = `${item.firstName} ${item.lastName}`.toLowerCase();
        return (
          fullName.includes(q) ||
          item.username.toLowerCase().includes(q) ||
          item.className.toLowerCase().includes(q) ||
          (item.courseName && item.courseName.toLowerCase().includes(q))
        );
      });
  }, [data, search]);

  if (userLoading || loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse uppercase tracking-widest">
        Filtrando alunos sem acompanhamento docente...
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
                Alunos Sem Acompanhamento Docente
              </h1>
              <p className="text-slate-500 font-medium">
                Alunos sem registro de observação de professores nos últimos 15 dias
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

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, matrícula, turma ou curso..."
              className="w-full md:w-96 px-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />

            <span className="text-xs font-black uppercase tracking-wider px-3.5 py-2 rounded-2xl bg-amber-50 text-amber-800 border border-amber-200">
              {students.length} {students.length === 1 ? "aluno pendente" : "alunos pendentes"}
            </span>
          </div>

          {error && (
            <div className="p-6 rounded-3xl bg-red-50 border border-red-200 text-red-700 font-bold text-sm mb-6">
              Erro ao carregar alunos: {error.message}
            </div>
          )}

          {students.length === 0 ? (
            <div className="bg-white p-12 rounded-[2.5rem] border border-slate-100 text-center">
              <p className="text-slate-400 font-bold italic">
                Todos os alunos possuem acompanhamento recente dos professores.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {students.map((student) => (
                <div
                  key={student.id}
                  className="bg-white p-6 rounded-[2rem] border border-amber-100 shadow-sm flex flex-col justify-between gap-4"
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
                        <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center font-black text-base">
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
                      <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        Turma: {student.className}
                      </span>
                      {student.courseName && (
                        <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {student.courseName}
                        </span>
                      )}
                      {student.adaptationLevel && (
                        <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          Adaptação: {student.adaptationLevel}
                        </span>
                      )}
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