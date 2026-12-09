import { useState } from 'react';
import { Btn, Empty, Field, Notice, RoleBadge, Sheet, inputCls } from '../ui';
import { useApp } from '../context';
import { I } from '../icons';
import { cx, norm } from '../lib/utils';
import { api } from '../lib/api';
import { ROLES, ROLE_KEYS, can, lvl } from '../lib/config';

/* ---------- Cadetes (Níveis 1 e 2) ---------- */
export function CadetsScreen() {
  const { data, user, run, confirm } = useApp();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const [aba, setAba] = useState('cadetes');
  const [areasDe, setAreasDe] = useState(null); // { user, sel: Set<localId> }
  const isMaster = can.changeRole(user);
  const locais = data.locais || [];
  const areasDo = (id) => locais.filter((l) => l.responsavelId === id);
  const nomeDe = (id) => (data.users.find((x) => x.id === id) || {}).nomeGuerra || 'outro cadete';
  const pend = data.users.filter((u) => u.status === 'pendente');
  const ativos = data.users.filter((u) => u.status === 'ativo');
  const list = data.users.filter((u) => u.status !== 'pendente')
    .filter((u) => !q || norm(u.nomeGuerra + ' ' + u.nomeCompleto + ' ' + u.email).includes(norm(q)))
    .sort((a, b) => lvl(a) - lvl(b) || a.nomeGuerra.localeCompare(b.nomeGuerra));
  const activeCount = (id) => data.tickets.filter((c) => c.responsavelId === id && c.status !== 'realizado').length;

  const remove = async (u) => {
    if (await confirm({ title: `Remover ${u.nomeGuerra}?`, message: 'O acesso será revogado. Chamados não concluídos deste usuário voltam para "Sem atribuição".', confirmLabel: 'Remover', danger: true }))
      run(() => api.users.remove(u.id, user), 'Usuário removido');
  };
  const setLevel = (u, perfil) => run(() => api.users.update(u.id, { perfil }, user), `${u.nomeGuerra}: ${ROLES[perfil].label}`);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-[32px] leading-none font-bold text-graphite-900 flex items-center gap-2"><I.Users size={26} className="text-navy-700" />Cadetes</h2>
        <p className="text-sm text-slate-500 mt-1">{ativos.length} ativos · {ROLE_KEYS.map((k) => `${ROLES[k].short}: ${ativos.filter((u) => u.perfil === k).length}`).join(' · ')}</p>
      </div>

      <div className="grid grid-cols-2 bg-slate-200/70 rounded-lg p-1" role="tablist">
        {[['cadetes', 'Cadetes', I.Users], ['locais', 'Locais e áreas', I.Pin]].map(([k, l, Ico]) => (
          <button key={k} role="tab" aria-selected={aba === k} onClick={() => setAba(k)}
            className={cx('min-h-[42px] rounded-md text-sm font-bold inline-flex items-center justify-center gap-1.5', aba === k ? 'bg-navy-800 text-gold-300 shadow' : 'text-graphite-700')}>
            <Ico size={16} />{l}
          </button>
        ))}
      </div>

      {aba === 'locais' ? <LocaisManager /> : <>

      {!isMaster && (
        <Notice tone="gold">
          <I.Shield size={20} className="text-navy-700 shrink-0 mt-0.5" />
          <span className="flex-1 text-sm">Como <b>Nível 2</b>, você aprova cadastros e gerencia usuários de <b>Nível 3</b>. Alterar níveis de acesso é exclusivo do <b>Nível 1</b>.</span>
        </Notice>
      )}

      {pend.length > 0 && (
        <section className="rounded-xl bg-[#f3f6fc] ring-1 ring-slate-200 border-l-[6px] border-l-gold-700 p-3 space-y-2">
          <p className="text-[15px] font-bold text-graphite-900 flex items-center gap-1.5"><I.UserPlus size={17} className="text-navy-800" />Cadastros aguardando aprovação</p>
          {pend.map((u) => (
            <div key={u.id} className="bg-white rounded-lg p-3 ring-1 ring-slate-200">
              <p className="font-bold">{u.nomeGuerra} <span className="font-normal text-slate-500 text-sm">· {u.nomeCompleto}</span></p>
              <p className="text-sm text-slate-500 break-all inline-flex items-center gap-1"><I.Mail size={13} />{u.email}</p>
              <p className="text-xs text-slate-500 mt-1">Entra como <RoleBadge perfil="nivel_3" /></p>
              <div className="grid grid-cols-2 gap-2 mt-2.5">
                <Btn size="sm" variant="success" onClick={() => run(() => api.users.update(u.id, { status: 'ativo', perfil: 'nivel_3' }, user), `${u.nomeGuerra} aprovado como Nível 3`)}><I.UserCheck size={16} />Aprovar</Btn>
                <Btn size="sm" variant="secondary" onClick={() => remove(u)}><I.UserX size={16} />Recusar</Btn>
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="relative">
        <I.Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className={cx(inputCls, 'pl-10')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou e-mail" />
      </div>

      <div className="space-y-2.5">
        {list.map((u) => {
          const manage = can.manageUser(user, u);
          const self = u.id === user.id;
          return (
            <div key={u.id} className="bg-white rounded-xl ring-1 ring-slate-200 p-3.5">
              <div className="flex items-start gap-3">
                <span className={cx('w-11 h-11 rounded-full grid place-items-center font-bold shrink-0', ROLES[u.perfil].avatar)}>{u.nomeGuerra.replace('Cad. ', '').slice(0, 1)}</span>
                <div className="flex-1">
                  <p className="font-bold text-graphite-900">{u.nomeGuerra}{self && <span className="text-xs font-semibold text-slate-500"> (você)</span>}</p>
                  <p className="text-sm text-slate-600">{u.nomeCompleto}</p>
                  <p className="text-xs text-slate-500 break-all inline-flex items-center gap-1"><I.Mail size={12} />{u.email}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <RoleBadge perfil={u.perfil} />
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800"><I.Clock size={12} />{activeCount(u.id)} em aberto</span>
                  </div>
                  {u.perfil === 'nivel_3' && (
                    <div className="mt-2">
                      <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1"><I.Pin size={12} />Áreas de atuação</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {areasDo(u.id).length
                          ? areasDo(u.id).map((l) => <span key={l.id} className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-navy-50 text-navy-800 ring-1 ring-navy-200">{l.nome}</span>)
                          : <span className="text-[11px] text-slate-400">Nenhuma área vinculada</span>}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {manage && isMaster && (
                <div className="mt-3">
                  <p className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1"><I.Shield size={13} />Nível de acesso</p>
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 rounded-lg p-1">
                    {ROLE_KEYS.map((k) => (
                      <button key={k} disabled={u.perfil === k} onClick={() => setLevel(u, k)}
                        className={cx('min-h-[38px] rounded-md text-xs font-bold leading-tight px-1', u.perfil === k ? ROLES[k].badge + ' shadow' : 'text-graphite-700 hover:bg-white')}>
                        Nível {ROLES[k].n}<span className="block font-semibold opacity-80">{ROLES[k].short}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {manage ? (
                <div className={cx('grid gap-2 mt-3', u.perfil === 'nivel_3' && u.status === 'ativo' ? 'grid-cols-3' : 'grid-cols-2')}>
                  <Btn size="sm" variant="secondary" onClick={() => setEdit({ ...u })}><I.Pencil size={15} />Editar</Btn>
                  {u.perfil === 'nivel_3' && u.status === 'ativo' && (
                    <Btn size="sm" variant="secondary" onClick={() => setAreasDe({ user: u, sel: new Set(areasDo(u.id).map((l) => l.id)) })}><I.Pin size={15} />Áreas</Btn>
                  )}
                  <Btn size="sm" variant="secondary" className="!text-red-700" disabled={self} onClick={() => remove(u)}><I.Trash size={15} />Remover</Btn>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500 flex items-center gap-1.5"><I.Lock size={13} />Somente o Nível 1 pode alterar este usuário.</p>
              )}
            </div>
          );
        })}
        {!list.length && <Empty icon={I.Users} title="Nenhum cadete encontrado" text="Tente outro termo de busca." />}
      </div>
      </>}

      {areasDe && (
        <Sheet title={`Áreas de ${areasDe.user.nomeGuerra}`} onClose={() => setAreasDe(null)} footer={<>
          <Btn variant="secondary" className="flex-1" onClick={() => setAreasDe(null)}><I.X size={18} />Cancelar</Btn>
          <Btn className="flex-1" onClick={async () => {
            const ok = await run(() => api.locais.setCadeteAreas(areasDe.user.id, [...areasDe.sel]), 'Áreas de atuação atualizadas');
            if (ok) setAreasDe(null);
          }}><I.Save size={18} />Salvar</Btn>
        </>}>
          <p className="text-sm text-slate-600">Chamados abertos nestes locais serão atribuídos automaticamente a <b>{areasDe.user.nomeGuerra}</b>. Cada local tem no máximo 1 responsável.</p>
          {!locais.length && <p className="text-sm text-slate-500">Nenhum local padrão cadastrado. Use a aba "Locais e áreas".</p>}
          <div className="space-y-1.5">
            {locais.map((l) => {
              const on = areasDe.sel.has(l.id);
              const deOutro = l.responsavelId && l.responsavelId !== areasDe.user.id;
              return (
                <label key={l.id} className={cx('flex items-start gap-3 rounded-lg p-2.5 ring-1 cursor-pointer', on ? 'bg-navy-50 ring-navy-300' : 'bg-white ring-slate-200')}>
                  <input type="checkbox" className="mt-1 w-5 h-5 accent-[#111d44]" checked={on} onChange={() => {
                    const n = new Set(areasDe.sel); on ? n.delete(l.id) : n.add(l.id); setAreasDe({ ...areasDe, sel: n });
                  }} />
                  <span className="flex-1 text-sm">
                    <span className="font-semibold text-graphite-900">{l.nome}</span>
                    {deOutro && <span className={cx('block text-xs', on ? 'text-amber-700 font-semibold' : 'text-slate-500')}>{on ? `Será transferido de ${nomeDe(l.responsavelId)}` : `Atual: ${nomeDe(l.responsavelId)}`}</span>}
                  </span>
                </label>
              );
            })}
          </div>
        </Sheet>
      )}

      {edit && (
        <Sheet title="Editar cadete" onClose={() => setEdit(null)} footer={<>
          <Btn variant="secondary" className="flex-1" onClick={() => setEdit(null)}><I.X size={18} />Cancelar</Btn>
          <Btn className="flex-1" onClick={async () => {
            const patch = { nomeGuerra: edit.nomeGuerra.trim(), nomeCompleto: edit.nomeCompleto.trim(), ...(isMaster ? { perfil: edit.perfil } : {}) };
            const ok = await run(() => api.users.update(edit.id, patch, user), 'Dados atualizados'); if (ok) setEdit(null);
          }}><I.Save size={18} />Salvar</Btn>
        </>}>
          <Field label="Nome de guerra" icon={I.User}><input className={inputCls} value={edit.nomeGuerra} onChange={(e) => setEdit({ ...edit, nomeGuerra: e.target.value })} /></Field>
          <Field label="Nome completo" icon={I.Text}><input className={inputCls} value={edit.nomeCompleto} onChange={(e) => setEdit({ ...edit, nomeCompleto: e.target.value })} /></Field>
          <Field label="E-mail institucional" icon={I.Mail} hint="O e-mail é o login e não pode ser alterado aqui."><input className={cx(inputCls, 'bg-slate-50 text-slate-500')} value={edit.email} disabled /></Field>
          <Field label="Nível de acesso" icon={I.Shield} hint={isMaster ? null : 'Somente o Nível 1 altera níveis de acesso.'}>
            <select className={cx(inputCls, !isMaster && 'bg-slate-50 text-slate-500')} value={edit.perfil} disabled={!isMaster} onChange={(e) => setEdit({ ...edit, perfil: e.target.value })}>
              {ROLE_KEYS.map((k) => <option key={k} value={k}>{ROLES[k].label}</option>)}
            </select>
          </Field>
        </Sheet>
      )}
    </div>
  );
}


/* ---------- Locais padrão e responsáveis por área (Níveis 1 e 2) ---------- */
export function LocaisManager() {
  const { data, run, confirm } = useApp();
  const [novo, setNovo] = useState('');
  const [ren, setRen] = useState(null); // { id, nome }
  const locais = data.locais || [];
  const executores = data.users.filter((u) => u.status === 'ativo' && u.perfil === 'nivel_3')
    .sort((a, b) => a.nomeGuerra.localeCompare(b.nomeGuerra));
  const semResp = locais.filter((l) => !l.responsavelId).length;
  const abertos = (nome) => data.tickets.filter((c) => c.status !== 'realizado' && norm(c.local).trim() === norm(nome).trim()).length;

  const criar = async (e) => {
    e.preventDefault();
    if (!novo.trim()) return;
    const ok = await run(() => api.locais.create(novo), 'Local cadastrado');
    if (ok) setNovo('');
  };

  return (
    <div className="space-y-3">
      <Notice tone="gold">
        <I.Pin size={20} className="text-navy-700 shrink-0 mt-0.5" />
        <span className="flex-1 text-sm">Chamados abertos em um local com responsável já entram <b>atribuídos</b> (Amarelo). Locais sem responsável entram <b>Vermelho</b>. {semResp > 0 && <b>{semResp} local(is) sem responsável.</b>}</span>
      </Notice>

      <form onSubmit={criar} className="flex gap-2">
        <input className={cx(inputCls, 'flex-1')} value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Novo local (ex.: BANHEIRO 8 MASC)" />
        <Btn type="submit" variant="gold" disabled={!novo.trim()}><I.Plus size={18} />Adicionar</Btn>
      </form>

      <div className="space-y-2">
        {locais.map((l) => (
          <div key={l.id} className={cx('bg-white rounded-xl ring-1 p-3', l.responsavelId ? 'ring-slate-200' : 'ring-red-200')}>
            <div className="flex items-start gap-2">
              <I.Pin size={16} className="text-navy-600 mt-0.5" />
              <p className="flex-1 font-bold text-[14px] text-graphite-900 leading-snug">{l.nome}</p>
              {abertos(l.nome) > 0 && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 whitespace-nowrap">{abertos(l.nome)} em aberto</span>}
            </div>
            <div className="flex gap-2 mt-2">
              <select className={cx(inputCls, 'flex-1 py-2', !l.responsavelId && 'text-red-700')} value={l.responsavelId || ''}
                onChange={(e) => run(() => api.locais.setResponsavel(l.id, e.target.value || null), e.target.value ? 'Responsável da área definido' : 'Área ficou sem responsável')}
                aria-label={`Responsável por ${l.nome}`}>
                <option value="">— Sem responsável —</option>
                {executores.map((u) => <option key={u.id} value={u.id}>{u.nomeGuerra}</option>)}
                {l.responsavelId && !executores.some((u) => u.id === l.responsavelId) && <option value={l.responsavelId}>Usuário fora do Nível 3</option>}
              </select>
              <button type="button" onClick={() => setRen({ id: l.id, nome: l.nome })} className="w-11 h-11 grid place-items-center rounded-lg ring-1 ring-slate-300 text-navy-700 shrink-0" aria-label={`Renomear ${l.nome}`}><I.Pencil size={16} /></button>
              <button type="button" className="w-11 h-11 grid place-items-center rounded-lg ring-1 ring-slate-300 text-red-700 shrink-0" aria-label={`Remover ${l.nome}`}
                onClick={async () => { if (await confirm({ title: 'Remover local?', message: `"${l.nome}" sai da lista padrão. Chamados já abertos nesse local não são alterados.`, confirmLabel: 'Remover', danger: true })) run(() => api.locais.remove(l.id), 'Local removido'); }}>
                <I.Trash size={16} />
              </button>
            </div>
          </div>
        ))}
        {!locais.length && <Empty icon={I.Pin} title="Nenhum local padrão" text="Adicione o primeiro local acima." />}
      </div>

      {ren && (
        <Sheet title="Renomear local" onClose={() => setRen(null)} footer={<>
          <Btn variant="secondary" className="flex-1" onClick={() => setRen(null)}><I.X size={18} />Cancelar</Btn>
          <Btn className="flex-1" onClick={async () => { const ok = await run(() => api.locais.rename(ren.id, ren.nome), 'Local renomeado'); if (ok) setRen(null); }}><I.Save size={18} />Salvar</Btn>
        </>}>
          <Field label="Nome do local" icon={I.Pin} hint="Chamados antigos continuam com o nome que tinham na abertura.">
            <input className={inputCls} value={ren.nome} onChange={(e) => setRen({ ...ren, nome: e.target.value })} />
          </Field>
        </Sheet>
      )}
    </div>
  );
}
