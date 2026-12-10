// src/features/planning/AdaAssistantModal.jsx
import React, { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, gql } from "@apollo/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Swal from "sweetalert2";
import { useAuth } from "../../context/AuthContext";

import IF_LOGO from "../../assets/if.png";

const GET_ADA_DATA = gql`
  query GetAda($sid: ID!, $subid: ID, $tid: ID) {
    adaHistory(studentId: $sid, subjectId: $subid, teacherId: $tid) {
      id
      question
      response
      createdAt
    }
    userById(id: $sid) {
      id
      firstName
      lastName
      username
      profileImage
      classGroup {
        name
        course {
          name
        }
      }
      teaProfile {
        disabilityDescription
        challengesAndTriggers
        strengthsAndInterests
        pedagogicalGuidelines
      }
    }
    subjectAccessibilityPlan(
      studentId: $sid
      subjectId: $subid
      teacherId: $tid
    ) {
      programmaticContent
      objectives
      methodology
      evaluation
    }
  }
`;

const ASK_ADA = gql`
  mutation AskAda(
    $sid: ID!
    $subid: ID
    $tid: ID
    $q: String!
    $mode: String!
  ) {
    askAda(
      studentId: $sid
      subjectId: $subid
      teacherId: $tid
      question: $q
      mode: $mode
    ) {
      success
      interaction {
        id
        response
      }
    }
  }
`;

const IMPORT_PLAN_PDF = gql`
  mutation ImportPlanPdf($studentId: ID!, $subjectId: ID!, $pdfFile: Upload!) {
    importSubjectPlanFromPdf(
      studentId: $studentId
      subjectId: $subjectId
      pdfFile: $pdfFile
    ) {
      success
      plan {
        id
        programmaticContent
        objectives
        methodology
        evaluation
      }
    }
  }
`;

export default function AdaAssistantModal({
  isOpen,
  onClose,
  studentId,
  subjectId,
  teacherId,
  initialMode = "ACTIVITY",
  onPlanUpdated,
}) {
  const { user } = useAuth();
  const isTeacher = user?.userType === "teacher";

  const mode = initialMode === "PEI" ? "PEI" : "ACTIVITY";
  const isPeiChat = mode === "PEI";

  const [question, setQuestion] = useState("");
  const bottomRef = useRef(null);
  const activeTeacherId = teacherId === "null" || !teacherId ? null : teacherId;

  const { data, refetch } = useQuery(GET_ADA_DATA, {
    variables: { sid: studentId, subid: subjectId, tid: activeTeacherId },
    skip: !isOpen,
    fetchPolicy: "network-only",
  });

  const [askAda, { loading: thinking }] = useMutation(ASK_ADA);
  const [importPlanPdf, { loading: importingPdf }] =
    useMutation(IMPORT_PLAN_PDF);

  const plan = data?.subjectAccessibilityPlan;
  const isPlanFilled = Boolean(
    plan?.programmaticContent && plan.programmaticContent.trim().length > 0,
  );
  const hasPei = Boolean(
    isPlanFilled &&
      (plan?.objectives || plan?.methodology || plan?.evaluation),
  );

  const filteredHistory = (data?.adaHistory || []).filter((item) => {
    const itemIsPei =
      item.question?.startsWith("[PEI]") ||
      (!item.question?.startsWith("[ATIVIDADE]") &&
        item.response?.includes("| Meta/Habilidade"));
    return isPeiChat ? itemIsPei : !itemIsPei;
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [filteredHistory.length, thinking]);

  if (!isOpen) return null;

  const handleAsk = async () => {
    if (!question.trim() || thinking) return;
    if (isPeiChat && !isPlanFilled) return;
    if (!isPeiChat && !hasPei) return;

    const currentQ = question;
    setQuestion("");
    try {
      await askAda({
        variables: {
          sid: studentId,
          subid: subjectId,
          tid: teacherId,
          q: currentQ,
          mode,
        },
      });
      await refetch();
      if (isPeiChat && typeof onPlanUpdated === "function") {
        await onPlanUpdated();
      }
    } catch (e) {
      Swal.fire("Atenção", e.message, "warning");
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      Swal.fire(
        "Arquivo inválido",
        "Selecione um arquivo PDF do plano de ensino.",
        "warning",
      );
      return;
    }

    try {
      const { data: res } = await importPlanPdf({
        variables: {
          studentId,
          subjectId,
          pdfFile: file,
        },
      });

      if (res?.importSubjectPlanFromPdf?.success) {
        await refetch();
        if (typeof onPlanUpdated === "function") {
          await onPlanUpdated();
        }
        Swal.fire(
          "Plano da disciplina carregado!",
          "Agora você pode gerar o PEI no Chat PEI para preencher o Plano de Acessibilidade.",
          "success",
        );
      }
    } catch (err) {
      Swal.fire("Erro ao ler PDF", err.message, "error");
    } finally {
      e.target.value = "";
    }
  };

  // --- EXPORTAÇÃO 1: PLANO DE AULA / ATIVIDADE ADAPTADA (LIMPO) ---
  const handlePrintLessonPlan = (aiResponseHTML) => {
    const s = data?.userById;
    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <html>
        <head>
          <title>Plano de Aula Adaptado - ${s?.firstName} ${s?.lastName}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 30px; color: #1e293b; line-height: 1.6; }
            .if-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #00913f; padding-bottom: 12px; margin-bottom: 20px; }
            .logo { height: 65px; }
            .doc-title { text-align: right; }
            .doc-title h1 { margin: 0; font-size: 16px; color: #00913f; text-transform: uppercase; }
            .doc-title p { margin: 2px 0 0; font-size: 11px; color: #64748b; font-weight: bold; }
            .meta-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 16px; margin-bottom: 24px; font-size: 12px; display: flex; justify-content: space-between; }
            .content { font-size: 13px; }
            .content strong { color: #0f172a; }
            .content blockquote, .content p:first-child { background: #f0fdf4; border-left: 4px solid #00913f; padding: 10px 14px; border-radius: 4px; margin-bottom: 18px; }
            .footer { margin-top: 50px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          <div class="if-header">
            <img src="${IF_LOGO}" class="logo" alt="IF Baiano">
            <div class="doc-title">
              <h1>Plano de Aula & Atividade Adaptada</h1>
              <p>INSTITUTO FEDERAL DE EDUCAÇÃO, CIÊNCIA E TECNOLOGIA BAIANO</p>
            </div>
          </div>

          <div class="meta-box">
            <div><strong>Discente:</strong> ${s?.firstName} ${s?.lastName} (${s?.username})</div>
            <div><strong>Turma:</strong> ${s?.classGroup?.name || "N/A"} — ${s?.classGroup?.course?.name || ""}</div>
          </div>

          <div class="content">
            ${aiResponseHTML}
          </div>

          <div class="footer">
            <span>Documento gerado com suporte pedagógico Ada (XAI)</span>
            <span>Assinatura Docente: _______________________________________</span>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 600);
  };

  // --- EXPORTAÇÃO 2: DOCUMENTO FORMAL DE PEI ---
  const handlePrintPEI = (aiResponseHTML) => {
    const s = data?.userById;
    const p = s?.teaProfile;

    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <html>
        <head>
          <title>PEI - ${s?.firstName} ${s?.lastName}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #000; line-height: 1.4; }
            .header-pei { background-color: #92d050; border: 1px solid #000; padding: 12px; text-align: center; font-weight: bold; font-size: 18px; margin-bottom: 0; }
            .table-pei { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .table-pei td { border: 1px solid #000; padding: 8px; font-size: 13px; vertical-align: top; }
            .label { font-weight: bold; display: block; margin-bottom: 2px; }
            .section-title { background-color: #f2f2f2; font-weight: bold; text-transform: uppercase; padding: 6px; border: 1px solid #000; margin-top: 15px; font-size: 13px; }
            .content-box { border: 1px solid #000; padding: 10px; min-height: 40px; font-size: 12px; margin-top: -1px; text-align: justify; }
            .if-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 15px; border-bottom: 2px solid #00913f; padding-bottom: 10px; }
            .logo { height: 70px; }
            .student-photo { width: 100px; height: 120px; object-fit: cover; border: 1px solid #000; display: block; margin: 0 auto; }
            .ai-content table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            .ai-content th { background-color: #92d050; border: 1px solid #000; padding: 6px; font-size: 11px; }
            .ai-content td { border: 1px solid #000; padding: 6px; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="if-header">
            <img src="${IF_LOGO}" class="logo">
            <div style="text-align: right; font-size: 10px; font-weight: bold;">
              INSTITUTO FEDERAL BAIANO<br>PLANO DE ENSINO INDIVIDUALIZADO (PEI)
            </div>
          </div>

          <div class="header-pei">IDENTIFICAÇÃO DO (A) DISCENTE</div>
          <table class="table-pei">
            <tr>
              <td style="width: 75%;"><span class="label">Nome completo:</span> ${s?.firstName} ${s?.lastName}</td>
              <td rowspan="3" style="width: 25%; text-align: center; vertical-align: middle;">
                ${
                  s?.profileImage
                    ? `<img src="${s.profileImage}" class="student-photo">`
                    : `<div style="font-size: 10px; color: #666; border: 1px dashed #ccc; height: 120px; display: flex; align-items: center; justify-content: center;">S/ FOTO</div>`
                }
              </td>
            </tr>
            <tr><td><span class="label">Matrícula:</span> ${s?.username}</td></tr>
            <tr><td><span class="label">Curso:</span> ${s?.classGroup?.course?.name || "Não informado"}</td></tr>
          </table>

          <div class="section-title">PARTE I - CARACTERIZAÇÃO DO DISCENTE (AEE)</div>
          <div class="content-box"><span class="label">Descrição da Deficiência:</span> ${p?.disabilityDescription || "Sem registros no dossiê."}</div>
          <div class="content-box"><span class="label">Gatilhos e Dificuldades:</span> ${p?.challengesAndTriggers || "Sem registros no dossiê."}</div>
          <div class="content-box"><span class="label">Habilidades e Hiperfoco:</span> ${p?.strengthsAndInterests || "Sem registros no dossiê."}</div>

          <div class="section-title">PARTE II - PLANO DE ACESSIBILIDADE (PROFESSOR)</div>
          <div class="content-box"><span class="label">Conteúdos / Adaptação:</span> ${plan?.programmaticContent || "Pendente de preenchimento."}</div>
          <div class="content-box"><span class="label">Metodologia (PEI):</span> ${plan?.methodology || "Pendente de preenchimento."}</div>

          <div class="ai-content">
            <div class="section-title">METAS, ESTRATÉGIAS E AVALIAÇÃO (ADAPTAÇÃO CURRICULAR)</div>
            ${aiResponseHTML}
          </div>
          
          <div style="margin-top: 50px; display: flex; justify-content: space-between; font-size: 10px;">
             <div style="border-top: 1px solid #000; width: 40%; text-align: center; padding-top: 5px;">Assinatura AEE / NAPNE</div>
             <div style="border-top: 1px solid #000; width: 40%; text-align: center; padding-top: 5px;">Assinatura Docente</div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 700);
  };

  const isBlocked = isPeiChat ? !isPlanFilled : !hasPei;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-end p-4 md:p-10 bg-slate-900/20 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg h-[88vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden border border-slate-200">
        {/* CABEÇALHO DEDICADO AO CHAT ESCOLHIDO */}
        <div
          className={`p-6 border-b border-slate-100 flex justify-between items-center ${
            isPeiChat ? "bg-indigo-600" : "bg-[#00913f]"
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl shadow-lg">
              <span>{isPeiChat ? "📋" : "📝"}</span>
            </div>
            <div>
              <h3 className="font-black text-white">
                {isPeiChat ? "Ada • Chat PEI" : "Ada • Chat Atividades"}
              </h3>
              <p className="text-[9px] text-white/80 font-black uppercase tracking-widest">
                {isPeiChat
                  ? "Gera PEI & Preenche Plano de Acessibilidade"
                  : "Adapta Atividades com Base no PEI"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-black/10 text-white flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        {/* ÁREA DE MENSAGENS OU BLOQUEIO */}
        {isBlocked ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
            <div className="w-20 h-20 rounded-3xl bg-amber-100 text-amber-600 flex items-center justify-center text-4xl mb-5 shadow-inner">
              🔒
            </div>

            {isPeiChat ? (
              <>
                <h4 className="text-xl font-black text-slate-800 mb-2">
                  Plano da Disciplina Pendente
                </h4>
                {isTeacher ? (
                  <>
                    <p className="text-sm text-slate-500 leading-relaxed mb-6">
                      Anexe o PDF ou preencha os dados do{" "}
                      <strong>Plano da Disciplina</strong> antes de gerar o PEI.
                    </p>

                    <div className="w-full max-w-xs space-y-3">
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        id="ada-plan-pdf-upload"
                        className="hidden"
                        onChange={handlePdfUpload}
                        disabled={importingPdf}
                      />
                      <label
                        htmlFor="ada-plan-pdf-upload"
                        className={`w-full py-3.5 px-5 rounded-2xl font-black text-xs uppercase shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          importingPdf
                            ? "bg-slate-300 text-slate-500 cursor-wait"
                            : "bg-[#00913f] text-white hover:bg-green-700"
                        }`}
                      >
                        <span>📄</span>
                        {importingPdf
                          ? "Extraindo dados do PDF..."
                          : "Anexar Plano em PDF"}
                      </label>

                      <button
                        type="button"
                        onClick={onClose}
                        className="w-full py-3 px-6 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase shadow-lg hover:bg-indigo-700 transition-all"
                      >
                        Voltar ao Dossiê
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-slate-500 leading-relaxed mb-6">
                      O <strong>Plano da Disciplina</strong> ainda não foi
                      cadastrado pelo professor responsável.
                    </p>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase shadow-lg hover:bg-indigo-700 transition-all"
                    >
                      Voltar
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <h4 className="text-xl font-black text-slate-800 mb-2">
                  PEI Ainda Não Criado
                </h4>
                <p className="text-sm text-slate-500 leading-relaxed mb-6">
                  Para gerar atividades adaptadas com economia de tokens, o{" "}
                  <strong>PEI</strong> precisa estar criado e salvo no{" "}
                  <strong>Plano de Acessibilidade</strong> desta disciplina.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase shadow-lg hover:bg-indigo-700 transition-all"
                >
                  Ir para o Chat PEI
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30 custom-scrollbar">
              {filteredHistory.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-6">
                  <span className="text-3xl mb-2">
                    {isPeiChat ? "📋" : "📝"}
                  </span>
                  <p className="text-xs font-bold uppercase tracking-wider">
                    {isPeiChat
                      ? "Peça para a Ada gerar o PEI com base no plano da disciplina."
                      : "Envie seu pedido para adaptar atividades usando o PEI."}
                  </p>
                </div>
              ) : (
                filteredHistory.map((item) => {
                  const cleanQuestion = item.question.replace(
                    /^\[(PEI|ATIVIDADE)\]\s*/,
                    "",
                  );

                  return (
                    <div key={item.id} className="space-y-4">
                      <div className="flex justify-end">
                        <div
                          className={`${
                            isPeiChat ? "bg-indigo-600" : "bg-[#00913f]"
                          } text-white p-4 rounded-2xl rounded-br-none max-w-[85%] text-sm shadow-md`}
                        >
                          {cleanQuestion}
                        </div>
                      </div>
                      <div className="flex justify-start">
                        <div className="bg-white border border-slate-200 text-slate-700 p-5 rounded-2xl rounded-tl-none shadow-sm w-full max-w-[95%]">
                          <div
                            className={`text-[9px] font-bold uppercase mb-2 ${
                              isPeiChat ? "text-indigo-600" : "text-[#00913f]"
                            }`}
                          >
                            Ada • {isPeiChat ? "PEI" : "Atividade Adaptada"}
                          </div>
                          <div
                            id={`ada-response-${item.id}`}
                            className="text-sm prose prose-slate max-w-none prose-table:border prose-table:border-slate-200"
                          >
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                h3: ({ node, ...props }) => (
                                  <div
                                    className={`font-black uppercase text-xs bg-slate-100 p-2 my-4 border-l-4 ${
                                      isPeiChat
                                        ? "border-indigo-600"
                                        : "border-[#00913f]"
                                    }`}
                                    {...props}
                                  />
                                ),
                                a: ({ node, ...props }) => (
                                  <a
                                    className="text-[#00913f] font-black underline hover:text-green-800"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    {...props}
                                  />
                                ),
                                table: ({ node, ...props }) => (
                                  <div className="overflow-x-auto my-4">
                                    <table
                                      className="w-full border-collapse border border-slate-300"
                                      {...props}
                                    />
                                  </div>
                                ),
                                th: ({ node, ...props }) => (
                                  <th
                                    className="border border-slate-300 bg-slate-50 p-2 text-[10px]"
                                    {...props}
                                  />
                                ),
                                td: ({ node, ...props }) => (
                                  <td
                                    className="border border-slate-300 p-2 text-[10px]"
                                    {...props}
                                  />
                                ),
                                strong: ({ node, ...props }) => (
                                  <b
                                    className="font-black text-slate-900"
                                    {...props}
                                  />
                                ),
                              }}
                            >
                              {item.response}
                            </ReactMarkdown>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const htmlContent = document.getElementById(
                                `ada-response-${item.id}`,
                              ).innerHTML;
                              isPeiChat
                                ? handlePrintPEI(htmlContent)
                                : handlePrintLessonPlan(htmlContent);
                            }}
                            className="mt-4 flex items-center gap-2 text-[10px] font-black text-slate-500 hover:text-[#00913f] uppercase transition-colors pt-4 border-t border-slate-100 w-full"
                          >
                            <span>🖨️</span>{" "}
                            {isPeiChat
                              ? "Baixar Documento PEI (PDF)"
                              : "Baixar Plano de Aula Adaptado (PDF)"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* INPUT DE MENSAGEM */}
            <div className="p-5 bg-white border-t border-slate-100">
              <div className="relative">
                <textarea
                  className={`w-full pl-6 pr-14 py-4 bg-slate-50 rounded-3xl border-none focus:ring-2 ${
                    isPeiChat ? "focus:ring-indigo-600" : "focus:ring-[#00913f]"
                  } outline-none text-sm text-slate-700 resize-none shadow-inner`}
                  placeholder={
                    isPeiChat
                      ? "Ex: Gere o PEI desta disciplina e preencha o Plano de Acessibilidade..."
                      : "Ex: Crie uma atividade prática sobre frações usando o hiperfoco do PEI..."
                  }
                  rows="1"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAsk();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAsk}
                  disabled={thinking || !question.trim()}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 ${
                    isPeiChat
                      ? "bg-indigo-600 hover:bg-indigo-700"
                      : "bg-[#00913f] hover:bg-green-700"
                  } text-white w-10 h-10 rounded-2xl flex items-center justify-center transition-all disabled:bg-slate-200 shadow-lg`}
                >
                  {thinking ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    "➤"
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}