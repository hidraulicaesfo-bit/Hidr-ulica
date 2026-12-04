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
  const isMaster = can.changeRole(user);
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
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <Btn size="sm" variant="secondary" onClick={() => setEdit({ ...u })}><I.Pencil size={15} />Editar</Btn>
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

