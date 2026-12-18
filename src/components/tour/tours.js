// src/components/tour/tours.js
// Registro dos tours guiados: um por página. Cada passo aponta para um elemento
// marcado com `data-tour="..."` na própria página. Passos cujo elemento não
// existe (ou está oculto, como o menu lateral no celular) são ignorados.
import { matchPath } from 'react-router-dom';

const STAFF = ['superuser', 'management', 'aee', 'teacher'];
const ALL = [...STAFF, 'student'];
const MANAGERS = ['superuser', 'management', 'aee'];

// Se os textos mudarem muito, troque o "v1" para mostrar os tours de novo a todos.
export const TOUR_DONE_PREFIX = 'eptea_tour_done_v1_';

// true = abre sozinho na primeira visita de cada página; false = só pelo botão "Tour".
export const TOUR_AUTO_START = true;

const step = (id, target, title, content, placement = 'bottom') => ({
  id,
  target: `[data-tour="${target}"]`,
  title,
  content,
  placement,
});

const TOURS = [
  {
    id: 'dashboard',
    path: '/dashboard',
    roles: STAFF,
    steps: [
      {
        id: 'welcome',
        title: 'Bem-vindo(a) ao EPTEA! 👋',
        content:
          'Este tour rápido mostra as principais áreas do sistema. Você pode avançar, voltar ou pular quando quiser. Cada página tem o seu próprio tour: use o botão "Tour", no canto superior direito, para vê-lo de novo.',
      },
      { ...step('menu-inicio', 'menu-inicio', 'Início', 'Leva de volta ao Painel de Controle, com os números e alertas mais importantes para o seu trabalho.', 'right') },
      { ...step('menu-instituicoes', 'menu-instituicoes', 'Instituições', 'Aqui você cadastra e acompanha as instituições que utilizam o sistema.', 'right'), roles: ['superuser'] },
      { ...step('menu-discente', 'menu-discente', 'Corpo Discente', 'Lista dos alunos da instituição. Cadastre novos alunos, vincule cada um à sua turma e abra o dossiê para acompanhar o desenvolvimento do estudante.', 'right'), roles: ['management', 'aee'] },
      { ...step('menu-cursos', 'menu-cursos', 'Cursos e Turmas', 'Acesse os cursos e as turmas, veja as disciplinas e os alunos de cada uma e entre no dossiê para trabalhar nos planos de cada estudante.', 'right') },
      {
        ...step(
          'menu-docente',
          'menu-docente',
          'Corpo Docente',
          (role) =>
            role === 'management'
              ? 'Cadastre e gerencie os docentes: crie contas, ative ou desative acessos e ajuste o papel entre Professor e AEE.'
              : 'Cadastre e gerencie os docentes: crie contas e ative ou desative acessos.',
          'right'
        ),
        roles: ['management', 'aee'],
      },
      { ...step('menu-jogos', 'menu-jogos', 'Jogos Educativos', 'Espaço com jogos educativos para apoiar as atividades com os estudantes.', 'right') },
      step(
        'dash-cards',
        'dash-cards',
        'Resumo de pendências',
        (role) =>
          role === 'teacher'
            ? 'Mostra os planos de acessibilidade ainda sem preenchimento e os alunos sem acompanhamento. Clique em um cartão para abrir a lista e resolver as pendências.'
            : role === 'superuser'
              ? 'Resumo das pendências: planos sem preenchimento, alunos sem acompanhamento e alunos sem disciplinas.'
              : 'Resumo das pendências da instituição: planos sem preenchimento, alunos sem acompanhamento e alunos sem disciplinas. Clique em um cartão para abrir a lista.'
      ),
      step('dash-alerts', 'dash-alerts', 'Alertas e notificações', 'Atualizações recentes de perfil, documentos e fórum. Use os filtros (Todas, Não lidas, Perfil, Docs e Fórum) para encontrar o que precisa e "Ver todas" para ampliar a lista.', 'top'),
      step('dash-overview', 'dash-overview', 'Visão geral em gráfico', 'Acompanhe as informações gerais em gráfico e use os filtros para refinar os dados exibidos.', 'top'),
      step('user-menu', 'user-menu', 'Seu perfil', 'Clique aqui para abrir "Meu Perfil" (foto, nome, e-mail verificado e troca de senha) ou para sair do sistema.'),
    ],
  },

  {
    id: 'profile',
    path: '/profile',
    roles: ALL,
    steps: [
      step('profile-card', 'profile-card', 'Sua conta', 'Aqui ficam os seus dados de acesso: nome, usuário, função e instituição.'),
      step('profile-email', 'profile-email', 'E-mail e verificação', 'Cadastre seu e-mail e confirme-o pelo link que enviamos. Só e-mails verificados recebem o link de "Esqueci minha senha", na tela de login.'),
      step('profile-password', 'profile-password', 'Alterar senha', 'Troque sua senha quando quiser. Use pelo menos 8 caracteres e evite senhas comuns ou só com números.'),
      step('profile-edit', 'profile-edit', 'Editar perfil', 'Atualize nome, sobrenome, e-mail e foto de perfil.'),
    ],
  },

  {
    id: 'change-password',
    path: '/change-password',
    roles: ALL,
    steps: [
      step('pw-card', 'pw-card', 'Primeiro acesso', 'Por segurança, é preciso trocar a senha inicial antes de continuar.'),
      step('pw-old', 'pw-old', 'Senha atual', 'No primeiro acesso, a senha atual é o seu próprio usuário (matrícula).'),
      step('pw-new', 'pw-new', 'Nova senha', 'Escolha uma senha com pelo menos 8 caracteres, que não seja comum nem apenas números. O ícone do olho mostra o que você digitou.'),
      step('pw-confirm', 'pw-confirm', 'Confirmação', 'Repita a nova senha para evitar erros de digitação.'),
      step('pw-submit', 'pw-submit', 'Salvar', 'Depois de salvar, você segue para completar o seu perfil.', 'top'),
    ],
  },

  {
    id: 'complete-profile',
    path: '/complete-profile',
    roles: ALL,
    steps: [
      step('cp-photo', 'cp-photo', 'Foto de perfil', 'Opcional: escolha uma foto para identificar a sua conta.'),
      step('cp-first', 'cp-first', 'Nome e sobrenome', 'Informe como você quer ser identificado(a) no sistema.'),
      step('cp-email', 'cp-email', 'E-mail', 'Usado para recuperar a senha. Depois de salvar, enviaremos um link de confirmação: abra-o para verificar o e-mail.'),
      step('cp-submit', 'cp-submit', 'Concluir', 'Salve para entrar no sistema.', 'top'),
    ],
  },

  {
    id: 'games',
    path: '/games',
    roles: ALL,
    steps: [
      step('page-header', 'page-header', 'Jogos Educativos', 'Espaço de jogos para apoiar o aprendizado. Esta área está em fase de design pedagógico, com implementação futura.'),
      step('filters', 'filters', 'Filtros', 'Escolha o curso e a área para ver apenas os jogos relacionados.'),
      step('list', 'list', 'Catálogo de jogos', 'Cada cartão traz a categoria, o título e a descrição de um jogo.', 'top'),
    ],
  },

  {
    id: 'institutions',
    path: '/institutions',
    roles: ['superuser'],
    steps: [
      step('page-header', 'page-header', 'Instituições', 'Gerenciamento das unidades parceiras que usam o EPTEA.'),
      step('primary-action', 'primary-action', 'Nova Instituição', 'Abre o formulário para cadastrar uma unidade: nome, usuário administrativo e senha master.', 'left'),
      step('list', 'list', 'Unidades cadastradas', 'Cada cartão mostra o nome da unidade e o usuário administrador (ADM) dela.', 'top'),
    ],
  },

  {
    id: 'create-institution',
    path: '/create-institution',
    roles: ['superuser'],
    steps: [
      step('ci-card', 'ci-card', 'Cadastrar instituição', 'Crie o acesso para uma nova unidade de ensino.'),
      step('ci-name', 'ci-name', 'Nome da instituição', 'Nome completo da unidade, como ela será exibida no sistema.'),
      step('ci-user', 'ci-user', 'Usuário do gestor', 'Será o login do gestor da unidade.'),
      step('ci-pass', 'ci-pass', 'Senha inicial', 'Crie uma senha segura e repasse ao gestor.'),
      step('ci-submit', 'ci-submit', 'Finalizar', 'Conclui o cadastro da instituição.', 'top'),
    ],
  },

  {
    id: 'subjects',
    path: '/subjects',
    roles: MANAGERS,
    steps: [
      step('page-header', 'page-header', 'Componentes Curriculares', 'Repositório institucional de disciplinas.'),
      step('primary-action', 'primary-action', 'Nova Disciplina', 'Cadastra um novo componente curricular para a instituição.', 'left'),
      step('list', 'list', 'Disciplinas cadastradas', 'Todas as disciplinas disponíveis para vincular às turmas e aos docentes.', 'top'),
    ],
  },

  {
    id: 'manage-assignments',
    path: '/manage-assignments',
    roles: MANAGERS,
    steps: [
      step('assign-class', 'assign-class', '1. Escolha a turma', 'Selecione a turma que receberá os professores e as disciplinas.'),
      step('assign-rows', 'assign-rows', '2. Vincule professores e disciplinas', 'Para cada professor, escolha o docente e marque as disciplinas que ele leciona nessa turma.', 'top'),
      step('assign-add', 'assign-add', 'Novo vínculo', 'Adiciona outra linha para vincular mais um professor à turma.', 'top'),
      step('assign-save', 'assign-save', 'Salvar a grade', 'Grava os vínculos da turma. Sem disciplinas vinculadas, os alunos da turma aparecem como "sem disciplinas".', 'top'),
    ],
  },

  {
    id: 'staff',
    path: '/staff',
    roles: MANAGERS,
    steps: [
      step('page-header', 'page-header', 'Corpo Docente', 'Os profissionais da sua instituição: professores regulares e especialistas AEE.'),
      step('primary-action', 'primary-action', 'Novo Profissional', 'Cadastra um professor ou especialista AEE. O profissional recebe um acesso inicial e troca a senha no primeiro login.', 'left'),
      step(
        'list',
        'list',
        'Profissionais ativos',
        (role) =>
          role === 'management'
            ? 'Cada cartão mostra a função do profissional. "Editar" altera a função entre Professor e AEE, e "Inativar" bloqueia o acesso (os inativos ficam no botão "Inativos").'
            : 'Cada cartão mostra a função do profissional. "Inativar" bloqueia o acesso (os inativos ficam no botão "Inativos").',
        'top'
      ),
    ],
  },

  {
    id: 'students',
    path: '/students',
    roles: MANAGERS,
    steps: [
      step('page-header', 'page-header', 'Alunos TEA', 'Todos os estudantes da instituição.'),
      step('primary-action', 'primary-action', 'Adicionar Estudante', 'Abre o cadastro: matrícula, nome, sobrenome, curso, turma e foto.', 'left'),
      step('filters', 'filters', 'Filtros', 'Filtre por curso e turma, mude a ordem alfabética ou use "Limpar Tudo" para ver todos de novo.'),
      step('list', 'list', 'Cartões dos alunos', 'Cada cartão mostra o aluno, o curso, a turma e o nível de adaptação. "Editar Cadastro" altera os dados, "Abrir anamnese" leva ao dossiê e "Inativar Estudante" desativa o acesso.', 'top'),
    ],
  },

  {
    id: 'students-without-subjects',
    path: '/students-without-subjects',
    roles: MANAGERS,
    steps: [
      step('page-header', 'page-header', 'Alunos Sem Disciplinas', 'Estudantes cuja turma ainda não tem disciplinas vinculadas. Sem elas, não há plano de acessibilidade para preencher.'),
      step('primary-action', 'primary-action', 'Gerenciar Atribuições', 'Vá para a tela em que professores e disciplinas são vinculados às turmas e resolva a pendência.', 'left'),
      step('filters', 'filters', 'Filtros', 'Filtre por curso e turma ou mude a ordem da lista.'),
      step('list', 'list', 'Lista de alunos', 'Clique em um cartão para abrir o dossiê do aluno.', 'top'),
    ],
  },

  {
    id: 'my-pending-students',
    path: '/my-pending-students',
    roles: STAFF,
    steps: [
      step('page-header', 'page-header', 'Planos sem preenchimento', 'Os alunos com plano de acessibilidade ainda não preenchido, e quantos aparecem no filtro atual.'),
      step('filters', 'filters', 'Filtros', 'Filtre por curso, turma (e docente, para AEE e gestão) e ordene a lista.'),
      step('list', 'list', 'Alunos e disciplinas pendentes', 'Em cada cartão, os botões com o nome das disciplinas abrem o dossiê do aluno naquela disciplina, onde você preenche o plano.', 'top'),
    ],
  },

  {
    id: 'unmonitored-students',
    path: '/unmonitored-students',
    roles: STAFF,
    steps: [
      step('page-header', 'page-header', 'Alunos sem acompanhamento', 'Alunos com plano sem preenchimento e/ou sem conversa com a IA nos últimos 15 dias.'),
      step('filters', 'filters', 'Filtros', 'Filtre por curso, turma (e docente, para AEE e gestão) e ordene a lista.'),
      step('list', 'list', 'Alunos e disciplinas', 'Os botões com o nome das disciplinas abrem o dossiê do aluno naquela disciplina para você retomar o acompanhamento.', 'top'),
    ],
  },

  {
    id: 'courses',
    path: '/courses',
    roles: STAFF,
    steps: [
      step('page-header', 'page-header', 'Cursos Ofertados', 'Os cursos da instituição. É o ponto de partida para chegar às turmas, disciplinas e alunos.'),
      step('primary-action', 'primary-action', 'Novo Curso', 'Cadastra um curso. Os cursos inativos ficam disponíveis no botão "Cursos Inativos".', 'left'),
      step('list', 'list', 'Lista de cursos', 'Clique em um curso para ver as turmas dele. A gestão também pode inativar cursos por aqui.', 'top'),
    ],
  },

  {
    id: 'course-classes',
    path: '/courses/:courseId/classes',
    roles: STAFF,
    steps: [
      step('page-header', 'page-header', 'Turmas do curso', 'As turmas (unidades) do curso selecionado. O botão 🔙 volta para a lista de cursos.'),
      step('primary-action', 'primary-action', 'Nova Turma', 'Cria uma turma e já permite vincular disciplinas e professores a ela.', 'left'),
      step('list', 'list', 'Lista de turmas', 'Clique em uma turma para gerenciar a grade de disciplinas e acessar os alunos.', 'top'),
    ],
  },

  {
    id: 'class-detail',
    path: '/classes/:id',
    roles: STAFF,
    steps: [
      step('page-header', 'page-header', 'Disciplinas da turma', 'As disciplinas ativas na turma. O botão 🔙 volta para a lista de turmas do curso.'),
      step('primary-action', 'primary-action', 'Crie sua disciplina', 'Professores podem criar uma disciplina nesta turma por aqui.', 'left'),
      step('list', 'list', 'Lista de disciplinas', 'Cada cartão mostra a disciplina e o professor responsável. Clique para ver os alunos TEA vinculados a ela.', 'top'),
    ],
  },

  {
    id: 'subject-students',
    path: '/classes/:classId/subject/:subjectId',
    roles: STAFF,
    steps: [
      step('page-header', 'page-header', 'Alunos da disciplina', 'Os alunos TEA vinculados a esta disciplina. O botão 🔙 volta para a página anterior.'),
      step('list', 'list', 'Cartões dos alunos', 'Cada cartão mostra o aluno e o nível de adaptação. "Abrir Anamnese & Plano" leva ao dossiê do aluno nesta disciplina, onde fica o plano de acessibilidade.', 'top'),
    ],
  },

  {
    id: 'dossie',
    path: '/students/:id/dossie',
    roles: STAFF,
    steps: [
      step('dossie-identity', 'dossie-identity', 'Dossiê do estudante', 'Reúne tudo sobre o acompanhamento do aluno: perfil, plano de acessibilidade, documentos e fórum.'),
      step('dossie-actions', 'dossie-actions', 'Ações do AEE e da gestão', '"Frequência AEE" registra os atendimentos (disponível ao abrir o dossiê fora de uma disciplina) e "Ajustar Anamnese" edita o perfil de desenvolvimento do aluno.', 'left'),
      step('dossie-plan', 'dossie-plan', 'Plano de Acessibilidade (PEI)', 'O plano do aluno nesta disciplina: conteúdos, metas, metodologia e avaliação. A etiqueta ao lado do título mostra em que etapa ele está.', 'bottom'),
      step('dossie-plan-discipline', 'dossie-plan-discipline', 'Plano da Disciplina', 'Primeiro passo do professor: informe o plano da disciplina. Ele libera a geração do PEI.', 'bottom'),
      step('dossie-plan-adapt', 'dossie-plan-adapt', 'Adaptar PEI', 'Ajuste manualmente o PEI da disciplina.', 'bottom'),
      step('dossie-plan-release', 'dossie-plan-release', 'Liberar PEI', 'AEE e gestão revisam e liberam o PEI para ser anexado.', 'bottom'),
      step('dossie-anamnese', 'dossie-anamnese', 'Perfil e diretrizes do AEE', 'Caracterização, histórico, particularidades, habilidades, comunicação, saúde e as diretrizes curriculares definidas pelo AEE.', 'top'),
      step('dossie-forum', 'dossie-forum', 'Fórum da disciplina', 'Conversa entre os profissionais sobre o aluno nesta disciplina.', 'top'),
      step('dossie-docs', 'dossie-docs', 'Documentação', 'Envie e consulte os documentos do aluno: planos e encaminhamentos do AEE e, dentro de uma disciplina, os do docente.', 'left'),
      step('dossie-generate', 'dossie-generate', 'Gerar PEI e Gerar Atividades', 'A assistente Ada ajuda a gerar o PEI e as atividades adaptadas. O fluxo é: plano da disciplina → PEI → atividades. O cadeado 🔒 indica que uma etapa anterior ainda precisa ser concluída.', 'top'),
    ],
  },
];

// Passo final de todos os tours: aponta para o próprio botão.
const FINAL_STEP = step(
  'tour-button',
  'tour-button',
  'Reveja quando quiser',
  'Este botão reabre o tour da página em que você estiver, sempre que precisar.',
  'bottom'
);

/** Tour da página atual para o papel informado, ou null se não houver. */
export function findTour(pathname, role) {
  const tour = TOURS.find((t) => matchPath({ path: t.path, end: true }, pathname));
  if (!tour || !tour.roles.includes(role)) return null;
  return tour;
}

const isVisible = (el) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** Passos aplicáveis ao papel cujos alvos existem na tela agora, mais o passo final. */
export function getAvailableSteps(tour, role) {
  return [...tour.steps, FINAL_STEP]
    .filter((s) => {
      if (s.roles && !s.roles.includes(role)) return false;
      if (!s.target) return true;
      return isVisible(document.querySelector(s.target));
    })
    .map((s) => ({
      ...s,
      content: typeof s.content === 'function' ? s.content(role) : s.content,
    }));
}
