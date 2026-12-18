// src/features/students/StudentList.jsx (ou caminho correspondente)
import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, gql } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import NavBar from '../../layouts/Navbar';
import Sidebar from '../../layouts/Sidebar';
import { useAuth } from "../../context/AuthContext";

// --- QUERIES E MUTATIONS (Com teaProfile adicionado) ---
const GET_STUDENT_PAGE_DATA = gql`
  query GetStudentData {
    myCourses { id name }
    myClasses { id name course { id name } }
    usersByInstitution { 
      id firstName lastName username userType profileImage isActive
      classGroup { id name course { id name } } 
      teaProfile { adaptationLevel }
    }
  }
`;

const CREATE_STUDENT = gql`
  mutation CreateStudent($reg: String!, $type: String!, $instId: ID, $classId: ID, $fName: String, $lName: String, $img: Upload) {
    createUser(registrationNumber: $reg, userType: $type, institutionId: $instId, classGroupId: $classId, firstName: $fName, lastName: $lName, profileImage: $img) {
      user { id username }
    }
  }
`;

const UPDATE_STUDENT_BASIC = gql`
  mutation UpdateStudent($id: ID!, $fName: String, $lName: String, $img: Upload, $classId: ID) {
    updateStudentInfo(id: $id, firstName: $fName, lastName: $lName, profileImage: $img, classGroupId: $classId) {
      success
    }
  }
`;

const TOGGLE_USER_STATUS = gql`
  mutation ToggleUser($id: ID!, $isActive: Boolean!) {
    toggleUserStatus(id: $id, isActive: $isActive) {
      success
    }
  }
`;

// Helper para mapear os níveis em rótulos e classes visuais
const getAdaptationBadge = (level) => {
  switch (level) {
    case 'LOW':
      return { label: 'Baixo Porte', bg: 'bg-emerald-50 text-emerald-600 border-emerald-200' };
    case 'MEDIUM':
      return { label: 'Médio Porte', bg: 'bg-amber-50 text-amber-600 border-amber-200' };
    case 'HIGH':
      return { label: 'Grande Porte', bg: 'bg-red-50 text-red-600 border-red-200' };
    default:
      return { label: 'Não Definido', bg: 'bg-slate-50 text-slate-400 border-slate-200' };
  }
};

export default function StudentList() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { data, loading, refetch, error } = useQuery(GET_STUDENT_PAGE_DATA);
  
  const [createStudent] = useMutation(CREATE_STUDENT);
  const [updateStudent] = useMutation(UPDATE_STUDENT_BASIC);
  const [toggleUser] = useMutation(TOGGLE_USER_STATUS);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showInactiveModal, setShowInactiveModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ reg: '', courseId: '', classId: '', firstName: '', lastName: '', photo: null });

  const [filterCourseId, setFilterCourseId] = useState('');
  const [filterClassId, setFilterClassId] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');

  const availableClassesForFilter = useMemo(() => {
    const classes = data?.myClasses || [];
    if (!filterCourseId) return classes;
    return classes.filter(c => c.course?.id === filterCourseId);
  }, [data, filterCourseId]);

  const availableClassesForModal = useMemo(() => {
    const classes = data?.myClasses || [];
    if (!form.courseId) return [];
    return classes.filter(c => c.course?.id === form.courseId);
  }, [data, form.courseId]);

  const filteredAndSortedStudents = useMemo(() => {
    let list = (data?.usersByInstitution || []).filter(u => u.userType === 'student' && u.isActive);
    if (filterCourseId) list = list.filter(s => s.classGroup?.course?.id === filterCourseId);
    if (filterClassId) list = list.filter(s => s.classGroup?.id === filterClassId);
    return [...list].sort((a, b) => {
      const nameA = (a.firstName || a.username).toLowerCase();
      const nameB = (b.firstName || b.username).toLowerCase();
      return sortOrder === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
    });
  }, [data, filterCourseId, filterClassId, sortOrder]);

  const inactiveStudents = useMemo(() => {
    return (data?.usersByInstitution || []).filter(u => u.userType === 'student' && !u.isActive);
  }, [data]);

  const handleOpenEdit = (s) => {
    setEditingId(s.id);
    setForm({ 
      reg: s.username, 
      courseId: s.classGroup?.course?.id || '',
      classId: s.classGroup?.id || '', 
      firstName: s.firstName || '', 
      lastName: s.lastName || '', 
      photo: null 
    });
    setIsModalOpen(true);
  };

  const handleToggleStatus = async (studentId, status) => {
    try {
      await toggleUser({ variables: { id: studentId, isActive: status } });
      Swal.fire('Sucesso!', status ? 'Estudante ativado com sucesso.' : 'Estudante inativado com sucesso.', 'success');
      refetch();
    } catch (err) {
      Swal.fire('Erro', err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.classId) return Swal.fire('Atenção', 'Selecione a turma de destino.', 'warning');
    try {
      if (editingId) {
        await updateStudent({ variables: { id: editingId, fName: form.firstName, lName: form.lastName, img: form.photo, classId: form.classId }});
        Swal.fire('Sucesso', 'Dados atualizados!', 'success');
      } else {
        const { data: resp } = await createStudent({ variables: { 
          reg: form.reg, type: 'student', instId: user?.institution?.id, classId: form.classId, fName: form.firstName, lName: form.lastName, img: form.photo 
        }});
        Swal.fire('Matriculado!', 'Aluno cadastrado.', 'success').then(() => navigate(`/students/${resp.createUser.user.id}/dossie`));
      }
      setIsModalOpen(false); refetch();
    } catch (err) { Swal.fire('Erro', err.message, 'error'); }
  };

  if (loading || authLoading) return <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse text-xl">EPTEA: CARREGANDO...</div>;
  if (error) return <p className="p-20 text-center text-red-500 font-bold">Erro: {error.message}</p>;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <NavBar user={user} />
      <div className="flex">
        <Sidebar user={user} />
        <main className="flex-1 p-6 md:p-10 max-w-7xl">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
            <h2 data-tour="page-header" className="text-4xl font-black text-slate-800 italic tracking-tight">Alunos TEA</h2>
            <div className="flex gap-3">
              {inactiveStudents.length > 0 && (
                <button 
                  onClick={() => setShowInactiveModal(true)} 
                  className="bg-slate-200 text-slate-700 px-6 py-4 rounded-2xl font-bold hover:bg-slate-300 transition-colors"
                >
                  Inativos ({inactiveStudents.length})
                </button>
              )}
              <button 
                onClick={() => { setEditingId(null); setForm({reg:'', courseId: '', classId:'', firstName:'', lastName:'', photo: null}); setIsModalOpen(true); }} 
                data-tour="primary-action" className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all"
              >
                ➕ Adicionar Estudante
              </button>
            </div>
          </div>

          <div data-tour="filters" className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 mb-8 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase ml-2">1. Curso</label>
              <select value={filterCourseId} onChange={(e) => { setFilterCourseId(e.target.value); setFilterClassId(''); }} className="w-full p-3 bg-slate-50 border-none rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="">Todos</option>
                {data?.myCourses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase ml-2">2. Turma</label>
              <select value={filterClassId} onChange={(e) => setFilterClassId(e.target.value)} className="w-full p-3 bg-slate-50 border-none rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="">Todas</option>
                {availableClassesForFilter.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Ordem</label>
              <button onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')} className="w-full p-3 bg-slate-50 rounded-xl font-bold text-slate-700 flex justify-between px-4 hover:bg-slate-100 transition-colors">{sortOrder === 'asc' ? 'A → Z' : 'Z → A'} <span>{sortOrder === 'asc' ? '🔼' : '🔽'}</span></button>
            </div>
            <button onClick={() => { setFilterCourseId(''); setFilterClassId(''); }} className="p-3 text-[10px] font-black uppercase text-indigo-600">Limpar Tudo</button>
          </div>

          <div data-tour="list" className="grid grid-cols-1 md:grid-cols-3 gap-6 scroll-mt-24">
            {filteredAndSortedStudents.map(s => {
              const badge = getAdaptationBadge(s.teaProfile?.adaptationLevel);
              return (
                <div key={s.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden relative flex flex-col justify-between">
                  
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleToggleStatus(s.id, false); }} 
                    className="absolute top-6 right-6 text-red-400 hover:text-red-600 text-[10px] font-black uppercase tracking-widest z-20 transition-colors"
                  >
                    Inativar Estudante
                  </button>

                  <div>
                    <div className="flex items-center gap-5 mb-6 relative z-10">
                       {s.profileImage ? <img src={s.profileImage} className="w-20 h-20 rounded-[1.8rem] object-cover border-4 border-slate-50 shadow-sm" alt="Perfil" /> : <div className="w-20 h-20 rounded-[1.8rem] bg-indigo-50 flex items-center justify-center text-3xl font-black text-indigo-300">{s.firstName?.charAt(0) || '🎓'}</div>}
                       <div className="overflow-hidden">
                         <h3 className="font-black text-xl text-slate-800 truncate leading-tight">{s.firstName ? `${s.firstName} ${s.lastName}` : s.username}</h3>
                         <div className="flex flex-col mt-1">
                            <span className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">{s.classGroup?.course?.name || 'S/ Curso'}</span>
                            <span className="text-[9px] font-bold text-slate-400 uppercase">{s.classGroup?.name || 'S/ Turma'}</span>
                         </div>
                       </div>
                    </div>

                    {/* --- FEEDBACK VISUAL DO NÍVEL DE ADAPTAÇÃO --- */}
                    <div className="mb-6 relative z-10">
                      <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border ${badge.bg}`}>
                        ⚡ Adaptação: {badge.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 relative z-10">
                     <button onClick={() => handleOpenEdit(s)} className="w-full py-2.5 bg-slate-50 text-slate-500 rounded-xl font-bold text-[10px] uppercase hover:bg-indigo-50 hover:text-indigo-600 transition-colors">✏️ Editar Cadastro</button>
                     <button onClick={() => navigate(`/students/${s.id}/dossie`)} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase hover:bg-indigo-600 transition-all shadow-lg">Abrir anamnese</button>
                  </div>
                  <div className="absolute -right-4 -bottom-4 text-8xl opacity-[0.03] font-black italic -rotate-12 select-none group-hover:scale-110 transition-transform">TEA</div>
                </div>
              );
            })}
          </div>

          {/* MODAL MATRÍCULA E EDIÇÃO */}
          {isModalOpen && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
              <div className="bg-white w-full max-w-md rounded-[3rem] p-10 shadow-2xl animate-in zoom-in duration-200">
                <header className="mb-8">
                    <h3 className="text-3xl font-black text-slate-800 italic">{editingId ? 'Ajustar Dados' : 'Novo Aluno'}</h3>
                </header>
                <form onSubmit={handleSubmit} className="space-y-5">
                  {!editingId && <input className="w-full p-4 bg-slate-50 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner" placeholder="Matrícula/Login" value={form.reg} onChange={e => setForm({...form, reg: e.target.value})} required />}
                  
                  <div className="grid grid-cols-2 gap-4">
                    <input className="w-full p-4 bg-slate-50 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner" placeholder="Nome" value={form.firstName} onChange={e => setForm({...form, firstName: e.target.value})} required />
                    <input className="w-full p-4 bg-slate-50 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner" placeholder="Sobrenome" value={form.lastName} onChange={e => setForm({...form, lastName: e.target.value})} required />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-3">1. Selecione o Curso</label>
                    <select className="w-full p-4 bg-slate-50 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner" value={form.courseId} onChange={e => setForm({...form, courseId: e.target.value, classId: ''})} required>
                      <option value="">Escolha o curso...</option>
                      {data?.myCourses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-3">2. Selecione a Turma</label>
                    <select className={`w-full p-4 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner transition-all ${!form.courseId ? 'bg-slate-100 opacity-50 cursor-not-allowed' : 'bg-slate-50'}`} value={form.classId} onChange={e => setForm({...form, classId: e.target.value})} disabled={!form.courseId} required>
                      <option value="">{form.courseId ? "Agora escolha a turma..." : "Selecione o curso primeiro"}</option>
                      {availableClassesForModal.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>

                  <div className="p-6 border-2 border-dashed border-slate-100 rounded-[2rem] text-center group hover:border-indigo-200 transition-colors">
                    <label className="cursor-pointer">
                      <input type="file" className="hidden" onChange={e => setForm({...form, photo: e.target.files[0]})} accept="image/*" />
                      <span className="text-indigo-600 text-xs font-black uppercase tracking-widest">{form.photo ? form.photo.name.substring(0, 15) : 'Escolher Foto'}</span>
                    </label>
                  </div>
                  <div className="flex gap-4 pt-4">
                    <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg">Salvar</button>
                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-4 bg-slate-100 text-slate-400 rounded-2xl font-bold">Sair</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* MODAL: ALUNOS INATIVOS */}
          {showInactiveModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
              <div className="bg-white p-10 rounded-[3rem] w-full max-w-lg shadow-2xl animate-in zoom-in duration-200">
                <h3 className="text-2xl font-black mb-6 text-slate-800 italic">Alunos Inativos</h3>
                
                <div className="space-y-4 max-h-[50vh] overflow-y-auto custom-scrollbar pr-2">
                  {inactiveStudents.map(student => (
                    <div key={student.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div>
                        <span className="font-bold text-slate-700 block text-lg">{student.firstName} {student.lastName}</span>
                        <span className="text-[10px] text-slate-400 font-black tracking-widest uppercase">@{student.username}</span>
                      </div>
                      <button 
                        onClick={() => handleToggleStatus(student.id, true)} 
                        className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-3 rounded-xl text-xs font-bold shadow-sm transition-all"
                      >
                        Ativar Estudante
                      </button>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={() => setShowInactiveModal(false)} 
                  className="mt-8 w-full py-4 bg-slate-100 text-slate-500 font-bold rounded-2xl hover:bg-slate-200 transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}