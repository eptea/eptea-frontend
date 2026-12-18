import React, { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useMutation, gql } from "@apollo/client";
import Swal from "sweetalert2";

import { useAuth } from "../../context/AuthContext";

import NavBar from "../../layouts/Navbar";
import Sidebar from "../../layouts/Sidebar";

import {
  DossieField,
  PlanField,
} from "../../components/dossie/UIComponents";
import { DocumentSection } from "../../components/dossie/DocumentSections";
import { ModalDossie } from "../../components/dossie/Modals";
import StudentForum from "../../components/dossie/StudentForum";
import AdaAssistantModal from "../../components/dossie/AdaAssistantModal";
import AEEAttendanceModal from "../../components/dossie/AEEAttendanceModal";

const SUAP_REVIEW_MESSAGE =
  "Para liberar essa função, por favor, encaminhar o PEI para juntada via SUAP para revisão do AEE.";

const GET_STUDENT_DOSSIE = gql`
  query GetDossie($id: ID!, $subjectId: ID, $teacherId: ID) {
    userById(id: $id) {
      id
      firstName
      lastName
      username
      profileImage
      classGroup {
        id
        name
      }

      documents {
        id
        title
        fileUrl
        createdAt
        category
        subject {
          id
          name
        }
        uploader {
          id
          firstName
          userType
        }
      }

      teaProfile {
        disabilityDescription
        adaptationLevel
        educationalHistory
        pastAdaptations
        institutionalHistory
        challengesAndTriggers
        strengthsAndInterests
        communicationProfile
        healthAndNutrition
        crisisIntervention
        pedagogicalGuidelines
        certificationType
        curriculumObjectives
        curriculumGoalsAndSkills
        curriculumMethodologyAndResources
        curriculumEvaluationGuidelines
        subjectAdaptationNotes
      }
    }

    subjectAccessibilityPlan(
      studentId: $id
      subjectId: $subjectId
      teacherId: $teacherId
    ) {
      id
      programmaticContent
      objectives
      methodology
      evaluation
    }

    studentPei(
      studentId: $id
      subjectId: $subjectId
      teacherId: $teacherId
    ) {
      id
      workflowStatus
      canAttachPei
      canGenerateActivities
      pedagogicalJustification
      adaptedContents
      goalsAndSkills
      methodologyAndResources
      evaluation
    }
  }
`;

const UPDATE_TEA = gql`
  mutation UpdateTEA(
    $id: ID!
    $disabilityDescription: String
    $adaptationLevel: String
    $educationalHistory: String
    $pastAdaptations: String
    $institutionalHistory: String
    $challengesAndTriggers: String
    $strengthsAndInterests: String
    $communicationProfile: String
    $healthAndNutrition: String
    $crisisIntervention: String
    $pedagogicalGuidelines: String
    $certificationType: String
    $curriculumObjectives: String
    $curriculumGoalsAndSkills: String
    $curriculumMethodologyAndResources: String
    $curriculumEvaluationGuidelines: String
    $subjectAdaptationNotes: String
  ) {
    updateTeaProfile(
      studentId: $id
      disabilityDescription: $disabilityDescription
      adaptationLevel: $adaptationLevel
      educationalHistory: $educationalHistory
      pastAdaptations: $pastAdaptations
      institutionalHistory: $institutionalHistory
      challengesAndTriggers: $challengesAndTriggers
      strengthsAndInterests: $strengthsAndInterests
      communicationProfile: $communicationProfile
      healthAndNutrition: $healthAndNutrition
      crisisIntervention: $crisisIntervention
      pedagogicalGuidelines: $pedagogicalGuidelines
      certificationType: $certificationType
      curriculumObjectives: $curriculumObjectives
      curriculumGoalsAndSkills: $curriculumGoalsAndSkills
      curriculumMethodologyAndResources: $curriculumMethodologyAndResources
      curriculumEvaluationGuidelines: $curriculumEvaluationGuidelines
      subjectAdaptationNotes: $subjectAdaptationNotes
    ) {
      success
    }
  }
`;

const UPDATE_SUBJECT_PLAN = gql`
  mutation UpdateSubjectPlan(
    $studentId: ID!
    $subjectId: ID!
    $programmaticContent: String
    $objectives: String
    $methodology: String
    $evaluation: String
  ) {
    updateSubjectAccessibilityPlan(
      studentId: $studentId
      subjectId: $subjectId
      programmaticContent: $programmaticContent
      objectives: $objectives
      methodology: $methodology
      evaluation: $evaluation
    ) {
      success
    }
  }
`;

const UPDATE_STUDENT_PEI = gql`
  mutation UpdateStudentPei(
    $studentId: ID!
    $subjectId: ID!
    $pedagogicalJustification: String
    $adaptedContents: String
    $goalsAndSkills: String
    $methodologyAndResources: String
    $evaluation: String
  ) {
    updateStudentPei(
      studentId: $studentId
      subjectId: $subjectId
      pedagogicalJustification: $pedagogicalJustification
      adaptedContents: $adaptedContents
      goalsAndSkills: $goalsAndSkills
      methodologyAndResources: $methodologyAndResources
      evaluation: $evaluation
    ) {
      success
      pei {
        id
        workflowStatus
        canAttachPei
        canGenerateActivities
        pedagogicalJustification
        adaptedContents
        goalsAndSkills
        methodologyAndResources
        evaluation
      }
    }
  }
`;

const RELEASE_PEI_ATTACHMENT = gql`
  mutation ReleasePeiAttachment(
    $studentId: ID!
    $subjectId: ID!
    $teacherId: ID
  ) {
    releasePeiAttachment(
      studentId: $studentId
      subjectId: $subjectId
      teacherId: $teacherId
    ) {
      success
      pei {
        id
        workflowStatus
        canAttachPei
        canGenerateActivities
      }
    }
  }
`;

const CONFIRM_PEI_ATTACHED = gql`
  mutation ConfirmPeiAttached($studentId: ID!, $subjectId: ID!) {
    confirmPeiAttached(studentId: $studentId, subjectId: $subjectId) {
      success
      pei {
        id
        workflowStatus
        canAttachPei
        canGenerateActivities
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

const IMPORT_PEI_PDF = gql`
  mutation ImportPeiPdf($studentId: ID!, $subjectId: ID!, $pdfFile: Upload!) {
    importPeiFromPdf(
      studentId: $studentId
      subjectId: $subjectId
      pdfFile: $pdfFile
    ) {
      success
      pei {
        id
        workflowStatus
        canAttachPei
        canGenerateActivities
        pedagogicalJustification
        adaptedContents
        goalsAndSkills
        methodologyAndResources
        evaluation
      }
    }
  }
`;

function ModalDisciplinaPlan({
  form,
  setForm,
  studentId,
  subjectId,
  onClose,
  onSave,
  onRefetch,
}) {
  const [importPlanPdf, { loading: importingPdf }] = useMutation(IMPORT_PLAN_PDF);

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
        variables: { studentId, subjectId, pdfFile: file },
      });

      if (res?.importSubjectPlanFromPdf?.success) {
        const updatedPlan = res.importSubjectPlanFromPdf.plan;
        if (updatedPlan) {
          setForm({
            programmaticContent: updatedPlan.programmaticContent || "",
            objectives: updatedPlan.objectives || "",
            methodology: updatedPlan.methodology || "",
            evaluation: updatedPlan.evaluation || "",
          });
        }
        await onRefetch();
        Swal.fire(
          "Plano da disciplina carregado!",
          "Os dados do plano da disciplina foram extraídos.",
          "success",
        );
      }
    } catch (err) {
      Swal.fire("Erro ao ler PDF", err.message, "error");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="bg-emerald-700 px-8 py-5 flex items-center justify-between text-white">
          <div>
            <h3 className="text-lg font-black italic">Plano da Disciplina</h3>
            <p className="text-[10px] text-emerald-100 font-bold uppercase tracking-widest">
              Anexar PDF ou revisar dados da disciplina antes do Chat PEI
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        <div className="p-6 md:p-8 overflow-y-auto space-y-5 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
            <div className="text-xs text-emerald-900">
              <p className="font-black uppercase tracking-wider">
                Importação por PDF
              </p>
              <p className="text-emerald-800/80 mt-0.5">
                Envie o PDF do plano de ensino para preencher os campos abaixo.
              </p>
            </div>
            <div>
              <input
                type="file"
                accept="application/pdf,.pdf"
                id="modal-disciplina-pdf"
                className="hidden"
                onChange={handlePdfUpload}
                disabled={importingPdf}
              />
              <label
                htmlFor="modal-disciplina-pdf"
                className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase cursor-pointer inline-flex items-center gap-2 transition-all ${
                  importingPdf
                    ? "bg-slate-300 text-slate-500 cursor-wait"
                    : "bg-emerald-700 text-white hover:bg-emerald-800"
                }`}
              >
                <span>📄</span>
                <span>{importingPdf ? "Lendo PDF..." : "Enviar PDF"}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Conteúdo Programático
            </label>
            <textarea
              rows={3}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-emerald-600 outline-none"
              value={form.programmaticContent || ""}
              onChange={(e) =>
                setForm({ ...form, programmaticContent: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Objetivos
            </label>
            <textarea
              rows={2}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-emerald-600 outline-none"
              value={form.objectives || ""}
              onChange={(e) => setForm({ ...form, objectives: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Metodologia
            </label>
            <textarea
              rows={2}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-emerald-600 outline-none"
              value={form.methodology || ""}
              onChange={(e) => setForm({ ...form, methodology: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Avaliação
            </label>
            <textarea
              rows={2}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-emerald-600 outline-none"
              value={form.evaluation || ""}
              onChange={(e) => setForm({ ...form, evaluation: e.target.value })}
            />
          </div>
        </div>

        <div className="px-8 py-5 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-black uppercase text-slate-600 hover:bg-slate-200 transition-all"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-6 py-2.5 rounded-xl text-xs font-black uppercase bg-emerald-700 text-white hover:bg-emerald-800 transition-all shadow-md"
          >
            Salvar Plano da Disciplina
          </button>
        </div>
      </div>
    </div>
  );
}

function ModalPeiAjuste({
  form,
  setForm,
  studentId,
  subjectId,
  canAttachPei,
  onClose,
  onSave,
  onRefetch,
}) {
  const [importPeiPdf, { loading: importingPeiPdf }] =
    useMutation(IMPORT_PEI_PDF);
  const [confirmPeiAttached] = useMutation(CONFIRM_PEI_ATTACHED);

  const handlePeiPdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!canAttachPei) {
      Swal.fire("Anexo bloqueado", SUAP_REVIEW_MESSAGE, "warning");
      e.target.value = "";
      return;
    }

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      Swal.fire("Arquivo inválido", "Selecione um arquivo PDF do PEI.", "warning");
      e.target.value = "";
      return;
    }

    try {
      const { data: res } = await importPeiPdf({
        variables: { studentId, subjectId, pdfFile: file },
      });

      if (res?.importPeiFromPdf?.success) {
        await confirmPeiAttached({ variables: { studentId, subjectId } });

        const updatedPei = res.importPeiFromPdf.pei;
        if (updatedPei) {
          setForm({
            pedagogicalJustification: updatedPei.pedagogicalJustification || "",
            adaptedContents: updatedPei.adaptedContents || "",
            goalsAndSkills: updatedPei.goalsAndSkills || "",
            methodologyAndResources: updatedPei.methodologyAndResources || "",
            evaluation: updatedPei.evaluation || "",
          });
        }
        await onRefetch();
        Swal.fire(
          "PEI anexado!",
          "PEI anexado com sucesso. A geração de atividades adaptadas e o chat de atividades foram liberados.",
          "success",
        );
      }
    } catch (err) {
      Swal.fire("Erro ao importar PDF do PEI", err.message, "error");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="bg-indigo-600 px-8 py-5 flex items-center justify-between text-white">
          <div>
            <h3 className="text-lg font-black italic">Ajustar PEI</h3>
            <p className="text-[10px] text-indigo-200 font-bold uppercase tracking-widest">
              Plano de Acessibilidade • Enviar PDF do PEI ou editar manualmente
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        <div className="p-6 md:p-8 overflow-y-auto space-y-5 flex-1">
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 border ${
              canAttachPei
                ? "bg-indigo-50 border-indigo-200"
                : "bg-amber-50 border-amber-300"
            }`}
          >
            <div className="text-xs text-slate-900 max-w-md">
              <p className="font-black uppercase tracking-wider">
                {canAttachPei ? "Anexar PDF do PEI" : "🔒 Anexar PEI Bloqueado"}
              </p>
              <p className="text-slate-700 mt-0.5">
                {canAttachPei
                  ? "Liberação confirmada pelo AEE. Envie o PDF do PEI para liberar o chat de atividades."
                  : SUAP_REVIEW_MESSAGE}
              </p>
            </div>
            <div>
              <input
                type="file"
                accept="application/pdf,.pdf"
                id="modal-pei-pdf"
                className="hidden"
                onChange={handlePeiPdfUpload}
                disabled={importingPeiPdf || !canAttachPei}
              />
              {canAttachPei ? (
                <label
                  htmlFor="modal-pei-pdf"
                  className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase cursor-pointer inline-flex items-center gap-2 transition-all ${
                    importingPeiPdf
                      ? "bg-slate-300 text-slate-500 cursor-wait"
                      : "bg-indigo-600 text-white hover:bg-indigo-700"
                  }`}
                >
                  <span>📤</span>
                  <span>
                    {importingPeiPdf ? "Anexando PDF..." : "Anexar PDF do PEI"}
                  </span>
                </label>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    Swal.fire("Anexo bloqueado", SUAP_REVIEW_MESSAGE, "warning")
                  }
                  className="px-4 py-2.5 rounded-xl font-black text-xs uppercase bg-slate-300 text-slate-600 cursor-not-allowed inline-flex items-center gap-2"
                >
                  <span>🔒</span>
                  <span>Anexar PEI Travado</span>
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Justificativa Pedagógica
            </label>
            <textarea
              rows={2}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-600 outline-none"
              value={form.pedagogicalJustification || ""}
              onChange={(e) =>
                setForm({ ...form, pedagogicalJustification: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Conteúdos / Adaptação
            </label>
            <textarea
              rows={3}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-600 outline-none"
              value={form.adaptedContents || ""}
              onChange={(e) =>
                setForm({ ...form, adaptedContents: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Metas / Habilidades e Objetivos
            </label>
            <textarea
              rows={2}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-600 outline-none"
              value={form.goalsAndSkills || ""}
              onChange={(e) =>
                setForm({ ...form, goalsAndSkills: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Metodologia, Recursos e Adaptações
            </label>
            <textarea
              rows={3}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-600 outline-none"
              value={form.methodologyAndResources || ""}
              onChange={(e) =>
                setForm({ ...form, methodologyAndResources: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Avaliação do PEI
            </label>
            <textarea
              rows={2}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-600 outline-none"
              value={form.evaluation || ""}
              onChange={(e) => setForm({ ...form, evaluation: e.target.value })}
            />
          </div>
        </div>

        <div className="px-8 py-5 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-black uppercase text-slate-600 hover:bg-slate-200 transition-all"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-6 py-2.5 rounded-xl text-xs font-black uppercase bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-md"
          >
            Salvar PEI
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StudentDossie() {
  const { id } = useParams();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const currentSubjectId = searchParams.get("subjectId");
  const currentTeacherId = searchParams.get("teacherId");

  const { data, loading, refetch, error } = useQuery(GET_STUDENT_DOSSIE, {
    variables: {
      id,
      subjectId: currentSubjectId || null,
      teacherId: currentTeacherId || null,
    },
    skip: !id,
    fetchPolicy: "network-only",
  });

  const [updateTEA] = useMutation(UPDATE_TEA);
  const [updateSubjectPlan] = useMutation(UPDATE_SUBJECT_PLAN);
  const [updateStudentPei] = useMutation(UPDATE_STUDENT_PEI);
  const [releasePeiAttachment, { loading: releasingPei }] = useMutation(
    RELEASE_PEI_ATTACHMENT,
  );

  const [isEditingGlobal, setIsEditingGlobal] = useState(false);
  const [isEditingPei, setIsEditingPei] = useState(false);
  const [isDisciplinaModalOpen, setIsDisciplinaModalOpen] = useState(false);
  const [isAdaOpen, setIsAdaOpen] = useState(false);
  const [adaMode, setAdaMode] = useState("ACTIVITY");
  const [form, setForm] = useState({});
  const [subjectForm, setSubjectForm] = useState({});
  const [peiForm, setPeiForm] = useState({});
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id, currentSubjectId, currentTeacherId]);

  useEffect(() => {
    if (data?.userById?.teaProfile) {
      const { __typename, ...clean } = data.userById.teaProfile;
      setForm(clean);
    }
    if (data?.subjectAccessibilityPlan) {
      const { __typename, id: planId, ...clean } = data.subjectAccessibilityPlan;
      setSubjectForm(clean);
    }
    if (data?.studentPei) {
      const {
        __typename,
        id: peiId,
        workflowStatus: _ws,
        canAttachPei: _cap,
        canGenerateActivities: _cga,
        ...clean
      } = data.studentPei;
      setPeiForm(clean);
    }
  }, [data]);

  const handleSaveGlobal = async () => {
    try {
      await updateTEA({ variables: { id, ...form } });
      Swal.fire("Sucesso!", "Dossiê e diretrizes do AEE atualizados.", "success");
      setIsEditingGlobal(false);
      refetch();
    } catch (e) {
      Swal.fire("Erro", e.message, "error");
    }
  };

  const handleSaveSubject = async () => {
    try {
      await updateSubjectPlan({
        variables: {
          studentId: id,
          subjectId: currentSubjectId,
          ...subjectForm,
        },
      });
      Swal.fire("Sucesso!", "Plano da disciplina salvo.", "success");
      setIsDisciplinaModalOpen(false);
      refetch();
    } catch (e) {
      Swal.fire("Erro", e.message, "error");
    }
  };

  const handleSavePei = async () => {
    try {
      const res = await updateStudentPei({
        variables: {
          studentId: id,
          subjectId: currentSubjectId,
          ...peiForm,
        },
      });
      const savedPei = res?.data?.updateStudentPei?.pei;
      setIsEditingPei(false);
      await refetch();

      if (savedPei && !savedPei.canAttachPei) {
        Swal.fire({
          icon: "info",
          title: "PEI salvo • Encaminhamento SUAP",
          text: SUAP_REVIEW_MESSAGE,
          confirmButtonColor: "#4f46e5",
        });
      } else {
        Swal.fire("Sucesso!", "PEI salvo.", "success");
      }
    } catch (e) {
      Swal.fire("Erro", e.message, "error");
    }
  };

  const handleReleasePei = async () => {
    try {
      await releasePeiAttachment({
        variables: {
          studentId: id,
          subjectId: currentSubjectId,
          teacherId: currentTeacherId || null,
        },
      });
      await refetch();
      Swal.fire(
        "PEI liberado!",
        "O professor recebeu o alerta de que o PEI foi liberado para anexo.",
        "success",
      );
    } catch (e) {
      Swal.fire("Erro ao liberar PEI", e.message, "error");
    }
  };

  const getInitials = (f, l) => {
    if (!f && !l) return "🎓";
    return `${f?.charAt(0) || ""}${l?.charAt(0) || ""}`.toUpperCase();
  };

  if (loading || authLoading)
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse text-xl uppercase tracking-widest">
        Sincronizando Dossiê PDI...
      </div>
    );

  if (error)
    return (
      <p className="p-20 text-center text-red-500 font-bold">
        Erro: {error.message}
      </p>
    );

  const student = data?.userById;
  const plan = data?.subjectAccessibilityPlan;
  const pei = data?.studentPei;

  const isPlanFilled = Boolean(
    plan?.programmaticContent && plan.programmaticContent.trim().length > 0,
  );

  const canAttachPei = Boolean(pei?.canAttachPei);
  const canOpenActivity = Boolean(pei?.canGenerateActivities);

  const workflowBadge = {
    DRAFT: {
      label: "Rascunho",
      cls: "bg-slate-100 text-slate-700 border-slate-200",
    },
    PENDING_SUAP_REVIEW: {
      label: "Aguardando SUAP / AEE",
      cls: "bg-amber-100 text-amber-800 border-amber-200",
    },
    APPROVED_FOR_ATTACHMENT: {
      label: "Liberado para anexo",
      cls: "bg-sky-100 text-sky-800 border-sky-200",
    },
    ATTACHED: {
      label: "PEI anexado",
      cls: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
  }[pei?.workflowStatus || "DRAFT"];

  const handleOpenAda = (selectedMode = "ACTIVITY") => {
    if (selectedMode === "PEI") {
      if (!isPlanFilled && user?.userType !== "teacher") {
        Swal.fire({
          icon: "warning",
          title: "Plano da Disciplina Pendente",
          text: "Aguarde o professor anexar/preencher o Plano da Disciplina antes de gerar o PEI.",
          confirmButtonColor: "#4f46e5",
        });
        return;
      }
      setAdaMode("PEI");
      setIsAdaOpen(true);
      return;
    }

    if (!canOpenActivity) {
      Swal.fire({
        icon: "info",
        title: "Chat de atividades bloqueado",
        text: canAttachPei
          ? "Anexe o PDF do PEI em 'Adaptar PEI' para confirmar 'PEI anexado' e liberar o chat de atividades."
          : SUAP_REVIEW_MESSAGE,
        confirmButtonColor: "#00913f",
      });
      return;
    }

    setAdaMode("ACTIVITY");
    setIsAdaOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] overflow-anchor-none">
      <NavBar user={user} />
      <div className="flex">
        <Sidebar user={user} />
        <main className="flex-1 p-6 md:p-10 max-w-7xl">
          {/* IDENTIDADE DO ALUNO */}
          <div className="bg-white rounded-[3rem] shadow-sm border border-slate-100 p-8 flex flex-col md:flex-row items-center gap-8 mb-10 relative overflow-hidden">
            <div className="relative z-10">
              {student?.profileImage ? (
                <img
                  src={student.profileImage}
                  alt="Perfil"
                  className="w-32 h-32 rounded-[2.5rem] object-cover border-4 border-slate-50 shadow-lg"
                />
              ) : (
                <div className="w-32 h-32 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white text-4xl font-black shadow-lg">
                  {getInitials(student?.firstName, student?.lastName)}
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 bg-indigo-500 text-white text-[10px] font-black px-4 py-1.5 rounded-full shadow-lg uppercase">
                {student?.classGroup?.name || "S/ Turma"}
              </div>
            </div>
            <div className="flex-1 text-center md:text-left z-10">
              <h1 className="text-4xl font-black text-slate-800 tracking-tighter italic">
                {student?.firstName} {student?.lastName}
              </h1>
              <p className="text-xs text-indigo-500 font-bold uppercase tracking-[0.2em] mt-2">
                Perfil do Estudante
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 z-10">
              {!currentSubjectId &&
                ["aee", "management"].includes(user?.userType) && (
                  <button
                    onClick={() => setIsAttendanceOpen(true)}
                    className="bg-indigo-100 text-indigo-700 px-6 py-4 rounded-2xl font-black text-xs shadow-sm hover:bg-indigo-200 transition-all border border-indigo-200"
                  >
                    📅 Frequência AEE
                  </button>
                )}

              {["aee", "management"].includes(user?.userType) && (
                <button
                  onClick={() => setIsEditingGlobal(true)}
                  className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-xs shadow-xl hover:bg-indigo-600 transition-all"
                >
                  ✏️ Ajustar Anamnese
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 space-y-10">
              {currentSubjectId && (
                <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden transition-all hover:shadow-md">
                  <div className="bg-indigo-600 px-8 py-6 flex flex-wrap gap-3 justify-between items-center text-white">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-lg font-black italic">
                          Plano de Acessibilidade
                        </h2>
                        {pei && workflowBadge && (
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${workflowBadge.cls}`}
                          >
                            {workflowBadge.label}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-indigo-200 font-bold uppercase tracking-widest mt-0.5">
                        PEI da Disciplina
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {user?.userType === "teacher" && (
                        <>
                          <button
                            type="button"
                            onClick={() => setIsDisciplinaModalOpen(true)}
                            className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 rounded-xl text-xs font-black transition-all uppercase shadow-sm"
                          >
                            📄 Plano da Disciplina
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsEditingPei(true)}
                            className="bg-white/20 px-5 py-2.5 rounded-xl text-xs font-black hover:bg-white/30 transition-all uppercase"
                          >
                            ✏️ Adaptar PEI
                          </button>
                        </>
                      )}

                      {["aee", "management"].includes(user?.userType) && pei && (
                        <button
                          type="button"
                          onClick={handleReleasePei}
                          disabled={
                            releasingPei ||
                            pei.workflowStatus === "APPROVED_FOR_ATTACHMENT" ||
                            pei.workflowStatus === "ATTACHED"
                          }
                          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all uppercase shadow-sm ${
                            pei.workflowStatus === "APPROVED_FOR_ATTACHMENT" ||
                            pei.workflowStatus === "ATTACHED"
                              ? "bg-emerald-500/80 text-white cursor-default"
                              : "bg-amber-400 hover:bg-amber-300 text-slate-900"
                          }`}
                        >
                          {releasingPei
                            ? "Liberando..."
                            : pei.workflowStatus === "ATTACHED"
                              ? "✓ PEI Anexado"
                              : pei.workflowStatus === "APPROVED_FOR_ATTACHMENT"
                                ? "✓ PEI Liberado"
                                : "🔓 Liberar PEI"}
                        </button>
                      )}
                    </div>
                  </div>

                  {pei && !canAttachPei && (
                    <div className="mx-8 mt-6 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                      🔒 {SUAP_REVIEW_MESSAGE}
                    </div>
                  )}

                  <div className="p-8 grid md:grid-cols-2 gap-8">
                    <PlanField
                      label="Conteúdos / Adaptação"
                      value={pei?.adaptedContents}
                    />
                    <PlanField
                      label="Metas / Habilidades"
                      value={pei?.goalsAndSkills}
                    />
                    <PlanField
                      label="Metodologia e Recursos (PEI)"
                      value={pei?.methodologyAndResources}
                    />
                    <PlanField
                      label="Avaliação (PEI)"
                      value={pei?.evaluation}
                    />
                  </div>
                </div>
              )}

              {/* DIRETRIZES CURRICULARES DO AEE (TODAS AS DISCIPLINAS) */}
              <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-indigo-100">
                <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
                  <h2 className="text-sm font-black text-indigo-600 uppercase tracking-[0.2em]">
                    Diretrizes Curriculares do AEE (Todas as Disciplinas)
                  </h2>
                  {["aee", "management"].includes(user?.userType) && (
                    <button
                      type="button"
                      onClick={() => setIsEditingGlobal(true)}
                      className="text-xs font-black uppercase px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all"
                    >
                      Editar Base AEE
                    </button>
                  )}
                </div>
                <div className="grid md:grid-cols-2 gap-8">
                  <DossieField
                    title="Objetivos (Base AEE)"
                    icon="🎯"
                    value={form.curriculumObjectives}
                  />
                  <DossieField
                    title="Metas e Habilidades (Base AEE)"
                    icon="🧩"
                    value={form.curriculumGoalsAndSkills}
                  />
                  <DossieField
                    title="Metodologias e Recursos (Base AEE)"
                    icon="🛠️"
                    value={form.curriculumMethodologyAndResources}
                  />
                  <DossieField
                    title="Avaliação (Base AEE)"
                    icon="📊"
                    value={form.curriculumEvaluationGuidelines}
                  />
                  <div className="md:col-span-2">
                    <DossieField
                      title="Observações por Componente Curricular"
                      icon="📚"
                      value={form.subjectAdaptationNotes}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
                <h2 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                  Perfil de Desenvolvimento Individual
                </h2>
                <div className="grid md:grid-cols-2 gap-8">
                  <DossieField
                    title="Caracterização"
                    icon="🏥"
                    value={form.disabilityDescription}
                  />
                  <DossieField
                    title="Histórico"
                    icon="📜"
                    value={form.educationalHistory}
                  />
                  <DossieField
                    title="Particularidades"
                    icon="⚡"
                    value={form.challengesAndTriggers}
                  />
                  <DossieField
                    title="Habilidades"
                    icon="🚀"
                    value={form.strengthsAndInterests}
                  />
                  <DossieField
                    title="Comunicação"
                    icon="🗣️"
                    value={form.communicationProfile}
                  />
                  <DossieField
                    title="Saúde"
                    icon="🍎"
                    value={form.healthAndNutrition}
                  />
                </div>
              </div>

              {currentSubjectId && (
                <div className="overflow-anchor-none">
                  <StudentForum
                    studentId={id}
                    subjectId={currentSubjectId}
                    teacherId={currentTeacherId}
                    userType={user?.userType}
                  />
                </div>
              )}
            </div>

            <div className="lg:col-span-4">
              <div className="sticky top-24 space-y-8">
                <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-8">
                  <h2 className="font-black text-xs uppercase text-slate-800 tracking-widest flex items-center gap-2">
                    <span>📄</span> Documentação
                  </h2>

                  <DocumentSection
                    title="Planos e encaminhamentos do AEE"
                    user={user}
                    docs={student?.documents?.filter(
                      (d) => d.subject === null && d.category !== "MEDICAL",
                    )}
                    color="indigo"
                    studentId={id}
                    category="PDI"
                    refetch={refetch}
                    canUpload={
                      ["aee", "management"].includes(user?.userType) &&
                      !currentSubjectId
                    }
                  />

                  {currentSubjectId && (
                    <DocumentSection
                      title="Planos e Encaminhamentos Docente"
                      user={user}
                      docs={student?.documents?.filter(
                        (d) => d.subject?.id === currentSubjectId,
                      )}
                      color="slate"
                      studentId={id}
                      subjectId={currentSubjectId}
                      category="MATERIAL"
                      refetch={refetch}
                      canUpload={
                        user?.userType === "teacher" || user?.userType === "aee"
                      }
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {currentSubjectId &&
        ["teacher", "aee"].includes(user?.userType) &&
        (() => {
          const canOpenPei = isPlanFilled || user?.userType === "teacher";

          return (
            <div className="fixed bottom-8 right-8 flex flex-col sm:flex-row gap-3 z-50">
              <button
                type="button"
                onClick={() => {
                  if (!canOpenPei) return;
                  handleOpenAda("PEI");
                }}
                className={`px-5 py-3.5 rounded-full shadow-2xl flex items-center gap-2.5 transition-all text-xs font-black uppercase tracking-wider ${
                  canOpenPei
                    ? "bg-indigo-600 text-white hover:scale-105 active:scale-95 cursor-pointer"
                    : "bg-slate-300 text-slate-500 cursor-not-allowed opacity-80"
                }`}
              >
                <span>{isPlanFilled ? "📋" : "🔒"}</span>
                <span>Gerar PEI</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenAda("ACTIVITY")}
                className={`px-5 py-3.5 rounded-full shadow-2xl flex items-center gap-2.5 transition-all text-xs font-black uppercase tracking-wider ${
                  canOpenActivity
                    ? "bg-[#00913f] text-white hover:scale-105 active:scale-95 cursor-pointer"
                    : "bg-slate-200 text-slate-500 hover:bg-slate-300 cursor-pointer"
                }`}
              >
                <span>{canOpenActivity ? "📝" : "🔒"}</span>
                <span>Gerar Atividades</span>
              </button>
            </div>
          );
        })()}

      {isEditingGlobal && (
        <ModalDossie
          form={form}
          setForm={setForm}
          onClose={() => setIsEditingGlobal(false)}
          onSave={handleSaveGlobal}
        />
      )}
      {isEditingPei && currentSubjectId && (
        <ModalPeiAjuste
          form={peiForm}
          setForm={setPeiForm}
          studentId={id}
          subjectId={currentSubjectId}
          canAttachPei={canAttachPei}
          onClose={() => setIsEditingPei(false)}
          onSave={handleSavePei}
          onRefetch={refetch}
        />
      )}
      {isDisciplinaModalOpen && currentSubjectId && (
        <ModalDisciplinaPlan
          form={subjectForm}
          setForm={setSubjectForm}
          studentId={id}
          subjectId={currentSubjectId}
          onClose={() => setIsDisciplinaModalOpen(false)}
          onSave={handleSaveSubject}
          onRefetch={refetch}
        />
      )}

      {currentSubjectId && (
        <AdaAssistantModal
          isOpen={isAdaOpen}
          onClose={() => setIsAdaOpen(false)}
          studentId={id}
          subjectId={currentSubjectId}
          teacherId={currentTeacherId}
          initialMode={adaMode}
          onPlanUpdated={refetch}
        />
      )}

      <AEEAttendanceModal
        isOpen={isAttendanceOpen}
        onClose={() => setIsAttendanceOpen(false)}
        studentId={id}
        studentName={`${student?.firstName || ""} ${student?.lastName || ""}`.trim()}
        currentUser={user}
      />
    </div>
  );
}