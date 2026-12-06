export const CONFIG = {
  CADET_CAN_SELF_ASSIGN: true,               // cadete pode assumir chamado sem responsável
  MAX_PHOTOS: 6,                             // por envio
  PHOTO_MAX_PX: 1024,                        // fotos são redimensionadas antes de salvar
};

/* Brasão da EsFO. Em produção, coloque o arquivo na pasta pública (ex.: /logo-esfo.png).
   Se a imagem não carregar, o cabeçalho mostra um escudo desenhado como fallback. */
export const LOGO_URL = '/logo-esfo.png';
export const APP_TITLE = 'Gestão Hidráulica';
export const APP_SUBTITLE = 'Bloco EsFO - PMPR';

/* Configurações estruturais (editáveis pelo Nível 1 na aba Configurações). */
export const DEFAULT_SETTINGS = {
  appTitle: APP_TITLE,
  appSubtitle: APP_SUBTITLE,
  logoUrl: LOGO_URL,
  emailDomains: ['pm.pr.gov.br'],
  lowStock: 3,
  locais: ['Banheiro 1º andar', 'Banheiro 2º andar', 'Banheiro 3º andar', 'Pia do corredor', 'Lavanderia', 'Bebedouro'],
};
export let SETTINGS = { ...DEFAULT_SETTINGS };
/** Atualiza as configurações em memória (carregadas do Supabase). */
export function setSettings(s) { SETTINGS = { ...DEFAULT_SETTINGS, ...s }; }

/* =====================================================================
   1b. NÍVEIS DE ACESSO E PERMISSÕES
   No Supabase: coluna profiles.role ∈ ('nivel_1','nivel_2','nivel_3'). As regras valem também no banco (supabase/schema.sql).
   ===================================================================== */
export const ROLES = {
  nivel_1: { n: 1, label: 'Nível 1 - Admin',    short: 'Admin',    badge: 'bg-gold-400 text-navy-900',      avatar: 'bg-gold-400 text-navy-900' },
  nivel_2: { n: 2, label: 'Nível 2 - Gerente',  short: 'Gerente',  badge: 'bg-navy-700 text-white',         avatar: 'bg-navy-800 text-white' },
  nivel_3: { n: 3, label: 'Nível 3 - Executor', short: 'Executor', badge: 'bg-slate-200 text-graphite-800', avatar: 'bg-slate-200 text-graphite-800' },
};
export const ROLE_KEYS = ['nivel_1', 'nivel_2', 'nivel_3'];
export const lvl = (u) => (u && ROLES[u.perfil] ? ROLES[u.perfil].n : 3);
export const can = {
  settings:     (u) => lvl(u) === 1,               // aba Configurações
  changeRole:   (u) => lvl(u) === 1,               // promover/rebaixar entre níveis
  deleteTicket: (u) => lvl(u) === 1,               // exclusão definitiva de chamados
  editStockItem:(u) => lvl(u) === 1,               // renomear material / alterar unidade
  deleteStock:  (u) => lvl(u) <= 2,                // excluir material
  manageStock:  (u) => lvl(u) <= 3,                // cadastrar, entrada, ajuste de quantidade (todos os níveis)
  manageTickets:(u) => lvl(u) <= 2,                // atribuir, reabrir, concluir qualquer chamado
  viewUsers:    (u) => lvl(u) <= 2,                // aba Cadetes + aprovar cadastros
  reports:      (u) => lvl(u) <= 2,                // relatórios
  manageUser:   (actor, target) => lvl(actor) === 1 || (lvl(actor) === 2 && lvl(target) === 3),
};
