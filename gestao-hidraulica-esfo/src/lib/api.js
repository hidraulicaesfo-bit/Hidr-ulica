/* =====================================================================
   API — integração com o Supabase.
   Toda escrita passa por funções do banco (RPC) que validam permissões
   e regras de negócio no servidor (ver supabase/schema.sql).
   ===================================================================== */
import { supabase } from './supabase';
import { DEFAULT_SETTINGS, SETTINGS, setSettings } from './config';
import { emailDomainOk } from './utils';

const BUCKET = 'fotos';
const URL_VALIDADE = 60 * 60; // links das fotos valem 1 hora (o app renova sozinho)

/** Converte o erro do Supabase em uma mensagem clara em português. */
function falha(error, padrao = 'Erro inesperado. Tente novamente.') {
  if (!error) return;
  const msg = error.message || '';
  const traducoes = [
    [/Invalid login credentials/i, 'E-mail ou senha incorretos.'],
    [/Email not confirmed/i, 'Confirme seu e-mail pelo link que enviamos antes de entrar.'],
    [/User already registered/i, 'Este e-mail já está cadastrado.'],
    [/Password should be at least/i, 'A senha deve ter pelo menos 6 caracteres.'],
    [/Database error saving new user/i, 'Cadastro recusado. Use seu e-mail institucional.'],
    [/rate limit/i, 'Muitas tentativas em pouco tempo. Aguarde alguns minutos.'],
    [/Failed to fetch|NetworkError/i, 'Sem conexão com o servidor. Verifique sua internet.'],
    [/JWT expired/i, 'Sua sessão expirou. Entre novamente.'],
  ];
  for (const [re, txt] of traducoes) if (re.test(msg)) throw new Error(txt);
  throw new Error(msg || padrao);
}
const ok = ({ data, error }) => { falha(error); return data; };
const rpc = async (fn, args) => ok(await supabase.rpc(fn, args));

/* ---------- Mapeamento banco (snake_case) → app (camelCase) ---------- */
const mapUser = (p) => p && ({
  id: p.id, nomeGuerra: p.nome_guerra, nomeCompleto: p.nome_completo, email: p.email,
  perfil: p.role, status: p.status, criadoEm: p.created_at,
});
const mapMaterial = (m) => ({ id: m.id, nome: m.nome, unidade: m.unidade, qtd: m.qtd });
const mapLocal = (l) => ({ id: l.id, nome: l.nome, responsavelId: l.responsavel_id, ordem: l.ordem });
const mapMove = (m) => ({ id: m.id, materialId: m.material_id, nome: m.nome, delta: m.delta, motivo: m.motivo, autorId: m.autor_id, em: m.em });

/* ---------- Fotos (Storage) ---------- */
async function enviarFotos(dataUrls, pasta) {
  const caminhos = [];
  for (const d of dataUrls || []) {
    const blob = await (await fetch(d)).blob();
    const caminho = `${pasta}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(caminho, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw new Error('Falha ao enviar foto: ' + error.message);
    caminhos.push(caminho);
  }
  return caminhos;
}

async function linksAssinados(caminhos) {
  const mapa = {};
  const unicos = [...new Set(caminhos)].filter(Boolean);
  for (let i = 0; i < unicos.length; i += 100) {
    const lote = unicos.slice(i, i + 100);
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(lote, URL_VALIDADE);
    if (error) continue; // sem foto não impede o app de funcionar
    (data || []).forEach((r) => { if (r.signedUrl) mapa[r.path] = r.signedUrl; });
  }
  return mapa;
}

/* =====================================================================
   SERVIÇOS
   ===================================================================== */
export const api = {
  settings: {
    async load() {
      const { data, error } = await supabase.from('app_settings').select('*').eq('id', 1).maybeSingle();
      if (error || !data) return SETTINGS;
      setSettings({
        appTitle: data.app_title, appSubtitle: data.app_subtitle, logoUrl: data.logo_url,
        emailDomains: data.email_domains || [], lowStock: data.low_stock, locais: data.locais || [],
      });
      return SETTINGS;
    },
    async save(s) {
      if (!Number.isInteger(s.lowStock)) throw new Error('Limite de estoque baixo inválido.');
      await rpc('salvar_configuracoes', {
        p_app_title: s.appTitle, p_app_subtitle: s.appSubtitle, p_logo_url: s.logoUrl,
        p_email_domains: s.emailDomains, p_low_stock: s.lowStock, p_locais: s.locais,
      });
      await api.settings.load();
    },
    async reset() { await api.settings.save(DEFAULT_SETTINGS); },
  },

  auth: {
    /** Perfil do usuário logado (pode estar "pendente") ou null. */
    async currentUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return null;
      const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
      if (error) falha(error);
      return data ? mapUser(data) : { id: session.user.id, email: session.user.email, nomeGuerra: session.user.email, nomeCompleto: '', perfil: 'nivel_3', status: 'pendente' };
    },
    async login(email, senha) {
      const e = String(email).trim().toLowerCase();
      if (!emailDomainOk(e)) throw new Error(`Use seu e-mail institucional (@${SETTINGS.emailDomains.join(', @')}).`);
      ok(await supabase.auth.signInWithPassword({ email: e, password: senha }));
    },
    /** Retorna { precisaConfirmar } — true quando o Supabase exige confirmação por e-mail. */
    async register({ nomeGuerra, nomeCompleto, email, senha }) {
      const e = String(email).trim().toLowerCase();
      if (!nomeGuerra.trim() || !nomeCompleto.trim()) throw new Error('Preencha nome de guerra e nome completo.');
      if (!emailDomainOk(e)) throw new Error(`Somente e-mails @${SETTINGS.emailDomains.join(', @')} são aceitos.`);
      if (String(senha).length < 6) throw new Error('A senha deve ter pelo menos 6 caracteres.');
      const data = ok(await supabase.auth.signUp({
        email: e, password: senha,
        options: { data: { nome_guerra: nomeGuerra.trim(), nome_completo: nomeCompleto.trim() }, emailRedirectTo: window.location.origin },
      }));
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('Este e-mail já está cadastrado.');
      return { precisaConfirmar: !data.session };
    },
    async logout() { await supabase.auth.signOut(); },
    async resetPassword(email) {
      ok(await supabase.auth.resetPasswordForEmail(String(email).trim().toLowerCase(), { redirectTo: window.location.origin }));
    },
    async updatePassword(senha) {
      if (String(senha).length < 6) throw new Error('A senha deve ter pelo menos 6 caracteres.');
      ok(await supabase.auth.updateUser({ password: senha }));
    },
  },

  users: {
    async list() {
      return ok(await supabase.from('profiles').select('*').order('nome_guerra')).map(mapUser);
    },
    async update(id, patch) {
      await rpc('atualizar_usuario', {
        p_id: id,
        p_nome_guerra: patch.nomeGuerra ?? null, p_nome_completo: patch.nomeCompleto ?? null,
        p_role: patch.perfil ?? null, p_status: patch.status ?? null,
      });
    },
    async remove(id) { await rpc('remover_usuario', { p_id: id }); },
  },

  tickets: {
    async list() {
      const rows = ok(await supabase.from('chamados')
        .select('*, historico:chamado_historico(*), usados:materiais_usados(*)')
        .order('criado_em', { ascending: false }).limit(500));
      const links = await linksAssinados(rows.flatMap((c) => [...(c.fotos_antes || []), ...(c.fotos_depois || [])]));
      return rows.map((c) => ({
        id: c.id, descricao: c.descricao, local: c.localizacao, especializada: c.especializada, status: c.status,
        responsavelId: c.responsavel_id, criadoPor: c.criado_por, criadoEm: c.criado_em, concluidoEm: c.concluido_em,
        fotosAntes: (c.fotos_antes || []).map((p) => links[p]).filter(Boolean),
        fotosDepois: (c.fotos_depois || []).map((p) => links[p]).filter(Boolean),
        materiaisUsados: (c.usados || []).sort((a, b) => a.em.localeCompare(b.em))
          .map((u) => ({ materialId: u.material_id, nome: u.nome, qtd: u.qtd, em: u.em, autorId: u.autor_id })),
        historico: (c.historico || []).sort((a, b) => a.em.localeCompare(b.em))
          .map((h) => ({ id: h.id, tipo: h.tipo, texto: h.texto, autorId: h.autor_id, em: h.em })),
      }));
    },
    async create({ descricao, local, especializada, fotos }, actor) {
      if (!descricao.trim() || !local.trim()) throw new Error('Informe a descrição e o local do problema.');
      const caminhos = await enviarFotos(fotos, `antes/${actor.id}`);
      const id = await rpc('criar_chamado', { p_descricao: descricao, p_local: local, p_especializada: !!especializada, p_fotos: caminhos });
      return { id };
    },
    async assign(id, userId) { await rpc('atribuir_chamado', { p_chamado: id, p_responsavel: userId || null }); },
    async setEspecializada(id, value) { await rpc('definir_especializada', { p_chamado: id, p_valor: value }); },
    async saveRepair(id, { obs, fotosDepois, materiais, concluir }) {
      const itens = (materiais || []).filter((m) => m.materialId).map((m) => ({ material_id: m.materialId, qtd: Number(m.qtd) }));
      if (itens.some((m) => !Number.isInteger(m.qtd) || m.qtd <= 0)) throw new Error('Informe quantidades inteiras maiores que zero.');
      const caminhos = await enviarFotos(fotosDepois, `depois/${id}`);
      await rpc('salvar_reparo', { p_chamado: id, p_obs: obs || '', p_fotos: caminhos, p_materiais: itens, p_concluir: !!concluir });
    },
    async reopen(id) { await rpc('reabrir_chamado', { p_chamado: id }); },
    async remove(id) {
      const fotos = await rpc('excluir_chamado', { p_chamado: id });
      if (fotos && fotos.length) await supabase.storage.from(BUCKET).remove(fotos);
    },
  },

  /* Locais padrão e áreas de atuação (Níveis 1 e 2 gerenciam; todos leem) */
  locais: {
    async list() { return ok(await supabase.from('locais_padrao').select('*').order('ordem').order('nome')).map(mapLocal); },
    async create(nome) { await rpc('local_criar', { p_nome: nome }); },
    async rename(id, nome) { await rpc('local_renomear', { p_id: id, p_nome: nome }); },
    async remove(id) { await rpc('local_excluir', { p_id: id }); },
    async setResponsavel(id, userId) { await rpc('local_definir_responsavel', { p_id: id, p_responsavel: userId || null }); },
    async setCadeteAreas(userId, localIds) { await rpc('cadete_definir_areas', { p_cadete: userId, p_locais: localIds }); },
  },

  stock: {
    async list() { return ok(await supabase.from('materiais').select('*').order('nome')).map(mapMaterial); },
    async moves() { return ok(await supabase.from('movimentos').select('*').order('em', { ascending: false }).limit(50)).map(mapMove); },
    async create({ nome, unidade, qtd }) { await rpc('material_criar', { p_nome: nome, p_unidade: unidade, p_qtd: Number(qtd) }); },
    async update(id, { nome, unidade, qtd }) { await rpc('material_ajustar', { p_id: id, p_nome: nome, p_unidade: unidade, p_qtd: Number(qtd) }); },
    async entrada(id, qtd) { await rpc('material_entrada', { p_id: id, p_qtd: Number(qtd) }); },
    async remove(id) { await rpc('material_excluir', { p_id: id }); },
  },
};
