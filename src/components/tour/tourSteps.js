// src/components/tour/tourSteps.js
// Definição dos passos do tour guiado. Cada passo aponta para um elemento
// marcado com `data-tour="..."`. Passos sem `target` aparecem centralizados.
// Passos cujo elemento não existe (ou está oculto, como o menu lateral no
// celular) são ignorados automaticamente.

export const TOUR_ROLES = ['superuser', 'management', 'aee', 'teacher'];

// Se o conteúdo do tour mudar muito, troque o "v1" para mostrá-lo de novo a todos.
export const TOUR_DONE_PREFIX = 'eptea_tour_done_v1_';
export const TOUR_REQUEST_KEY = 'eptea_tour_request';

const TOUR_STEPS = [
  {
    id: 'welcome',
    title: 'Bem-vindo(a) ao EPTEA! 👋',
    content:
      'Este tour rápido mostra as principais áreas do sistema. Você pode avançar, voltar ou pular quando quiser. Para rever depois, abra o menu do seu usuário (canto superior direito) e escolha "Tour guiado".',
  },
  {
    id: 'menu-inicio',
    target: '[data-tour="menu-inicio"]',
    placement: 'right',
    title: 'Início',
    content:
      'Leva de volta ao Painel de Controle, com os números e alertas mais importantes para o seu trabalho.',
  },
  {
    id: 'menu-instituicoes',
    target: '[data-tour="menu-instituicoes"]',
    placement: 'right',
    roles: ['superuser'],
    title: 'Instituições',
    content: 'Aqui você cadastra e acompanha as instituições que utilizam o sistema.',
  },
  {
    id: 'menu-discente',
    target: '[data-tour="menu-discente"]',
    placement: 'right',
    roles: ['management', 'aee'],
    title: 'Corpo Discente',
    content:
      'Lista dos alunos da instituição. Cadastre novos alunos, vincule cada um à sua turma e abra o dossiê para acompanhar o desenvolvimento do estudante.',
  },
  {
    id: 'menu-cursos',
    target: '[data-tour="menu-cursos"]',
    placement: 'right',
    title: 'Cursos e Turmas',
    content:
      'Acesse os cursos e as turmas, veja as disciplinas e os alunos de cada uma e entre no dossiê para trabalhar nos planos de cada estudante.',
  },
  {
    id: 'menu-docente',
    target: '[data-tour="menu-docente"]',
    placement: 'right',
    roles: ['management', 'aee'],
    title: 'Corpo Docente',
    content: (role) =>
      role === 'management'
        ? 'Cadastre e gerencie os docentes: crie contas, ative ou desative acessos e ajuste o papel entre Professor e AEE.'
        : 'Cadastre e gerencie os docentes: crie contas e ative ou desative acessos.',
  },
  {
    id: 'menu-jogos',
    target: '[data-tour="menu-jogos"]',
    placement: 'right',
    title: 'Jogos Educativos',
    content: 'Espaço com jogos educativos para apoiar as atividades com os estudantes.',
  },
  {
    id: 'dash-cards',
    target: '[data-tour="dash-cards"]',
    placement: 'bottom',
    title: 'Resumo de pendências',
    content: (role) =>
      role === 'teacher'
        ? 'Mostra os planos de acessibilidade ainda sem preenchimento e os alunos sem acompanhamento. Clique em um cartão para abrir a lista e resolver as pendências.'
        : role === 'superuser'
          ? 'Resumo das pendências: planos sem preenchimento, alunos sem acompanhamento e alunos sem disciplinas.'
          : 'Resumo das pendências da instituição: planos sem preenchimento, alunos sem acompanhamento e alunos sem disciplinas. Clique em um cartão para abrir a lista.',
  },
  {
    id: 'dash-alerts',
    target: '[data-tour="dash-alerts"]',
    placement: 'top',
    title: 'Alertas e notificações',
    content:
      'Atualizações recentes de perfil, documentos e fórum. Use os filtros (Todas, Não lidas, Perfil, Docs e Fórum) para encontrar o que precisa e "Ver todas" para ampliar a lista.',
  },
  {
    id: 'dash-overview',
    target: '[data-tour="dash-overview"]',
    placement: 'top',
    title: 'Visão geral em gráfico',
    content: 'Acompanhe as informações gerais em gráfico e use os filtros para refinar os dados exibidos.',
  },
  {
    id: 'user-menu',
    target: '[data-tour="user-menu"]',
    placement: 'bottom',
    title: 'Seu perfil',
    content:
      'Clique aqui para abrir "Meu Perfil" (foto, nome, e-mail verificado e troca de senha), rever este tour ou sair do sistema.',
  },
  {
    id: 'finish',
    title: 'Tudo pronto! ✅',
    content:
      'Agora é só explorar. Em caso de dúvida, volte a este tour pelo menu do seu usuário, na opção "Tour guiado".',
  },
];

const isVisible = (el) => !!el && el.getClientRects().length > 0;

/** Passos aplicáveis ao papel e cujos alvos existem na tela agora. */
export function getAvailableSteps(role) {
  return TOUR_STEPS.filter((step) => {
    if (step.roles && !step.roles.includes(role)) return false;
    if (!step.target) return true;
    return isVisible(document.querySelector(step.target));
  }).map((step) => ({
    ...step,
    content: typeof step.content === 'function' ? step.content(role) : step.content,
  }));
}
