import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import NavBar from "../layouts/Navbar";
import Sidebar from "../layouts/Sidebar";
import { useAuth } from "../context/AuthContext";

const ROLE_LABELS = {
  teacher: "Professor(a)",
  aee: "Especialista AEE",
  management: "Gestão Escolar",
  student: "Estudante",
  superuser: "Administrador Global",
};

const SUPPORT_EMAIL = "eptea.ifbaiano@gmail.com";

export default function AccessDenied() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const currentRoleLabel =
    ROLE_LABELS[user?.userType] || user?.userType || "Usuário autenticado";

  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `Solicitação de verificação de permissão — ${location.pathname}`
  )}&body=${encodeURIComponent(
    `Olá equipe de suporte,\n\nAcredito que houve um bloqueio indevido de acesso na plataforma.\n\n- Rota: ${location.pathname}\n- Usuário: ${user?.username || "não identificado"}\n- Perfil atual: ${currentRoleLabel}\n- Instituição: ${user?.institution?.name || "não identificada"}\n\nDetalhes adicionais:\n`
  )}`;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800">
      <NavBar user={user} />

      <div className="flex">
        <Sidebar user={user} />

        <main className="flex-1 p-6 md:p-10 max-w-4xl mx-auto">
          <div className="bg-white rounded-[2.5rem] border border-slate-200/80 shadow-sm overflow-hidden">
            {/* Faixa superior */}
            <div className="bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 px-8 py-6 text-white flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center text-2xl">
                  🛡️
                </span>
                <div>
                  <p className="text-[11px] font-black uppercase tracking-widest text-white/80">
                    Rota Protegida • Controle de Acesso por Perfil (RBAC)
                  </p>
                  <h1 className="text-2xl md:text-3xl font-black italic tracking-tight">
                    Acesso Não Autorizado
                  </h1>
                </div>
              </div>

              <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-black/20 border border-white/20">
                Perfil atual: {currentRoleLabel}
              </span>
            </div>

            {/* Corpo principal */}
            <div className="p-8 md:p-10 space-y-8">
              <div className="space-y-3">
                <h2 className="text-lg font-extrabold text-slate-800">
                  Você não possui permissão para acessar esta página.
                </h2>
                <p className="text-slate-600 leading-relaxed text-sm md:text-base">
                  Esta área é restrita a perfis específicos da instituição para resguardar
                  informações pedagógicas, registros de acompanhamento e dados pessoais
                  vinculados ao seu papel no sistema.
                </p>
              </div>

              {/* Bloco LGPD */}
              <div className="rounded-3xl bg-slate-50 border border-slate-200/90 p-6 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">⚖️</span>
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-800">
                      Proteção de Dados e Conformidade com a LGPD (Lei nº 13.709/2018)
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                    Privacidade por Desenho
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs md:text-sm text-slate-600">
                  <div className="bg-white p-4 rounded-2xl border border-slate-100">
                    <p className="font-bold text-slate-800 mb-1">
                      Princípio da Finalidade e Adequação (Art. 6º, I e II)
                    </p>
                    <p className="leading-relaxed">
                      O tratamento de dados pessoais só ocorre para propósitos legítimos,
                      específicos e compatíveis com a função exercida no ambiente escolar.
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-100">
                    <p className="font-bold text-slate-800 mb-1">
                      Princípio da Necessidade (Art. 6º, III)
                    </p>
                    <p className="leading-relaxed">
                      O acesso às informações é limitado ao estritamente necessário para
                      cumprir as atribuições pedagógicas ou administrativas de cada perfil.
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-100">
                    <p className="font-bold text-slate-800 mb-1">
                      Segurança e Prevenção (Art. 6º, VII e VIII • Art. 46)
                    </p>
                    <p className="leading-relaxed">
                      A plataforma adota medidas técnicas e administrativas de controle de
                      acesso para prevenir acessos não autorizados e exposições indevidas.
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-100">
                    <p className="font-bold text-slate-800 mb-1">
                      Cuidado com Dados Sensíveis (Art. 5º, II e Art. 11)
                    </p>
                    <p className="leading-relaxed">
                      Informações ligadas à saúde, laudos, condições neurodivergentes ou
                      atendimento especializado exigem salvaguardas reforçadas de sigilo.
                    </p>
                  </div>
                </div>

                <blockquote className="border-l-4 border-indigo-500 pl-4 py-1 text-xs text-slate-600 italic">
                  “O controlador e o operador devem adotar medidas de segurança, técnicas e
                  administrativas aptas a proteger os dados pessoais de acessos não
                  autorizados...” — LGPD, Art. 46.
                </blockquote>
              </div>

              {/* Suporte */}
              <div className="rounded-3xl bg-indigo-50/70 border border-indigo-100 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-slate-800">
                    Acredita ser um erro? Contate o suporte.
                  </p>
                  <p className="text-xs text-slate-600">
                    Se o seu perfil deveria ter acesso a esta área, envie um e-mail para{" "}
                    <a
                      href={mailtoHref}
                      className="font-bold text-indigo-700 underline hover:text-indigo-800"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                    .
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {copied ? "E-mail copiado!" : "Copiar e-mail"}
                  </button>

                  <a
                    href={mailtoHref}
                    className="px-4 py-2 rounded-xl text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
                  >
                    Contatar suporte →
                  </a>
                </div>
              </div>

              {/* Ações */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="px-5 py-3 rounded-2xl text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  ← Voltar
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/dashboard", { replace: true })}
                  className="px-6 py-3 rounded-2xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer"
                >
                  Ir para o Painel de Controle
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}