import { useState } from 'react';
import { Btn, RoleBadge } from '../ui';
import { useApp } from '../context';
import { I } from '../icons';
import { cx } from '../lib/utils';
import { api } from '../lib/api';
import { ROLES, SETTINGS, can } from '../lib/config';
import { NewPasswordSheet } from './Login';

/* ---------- Perfil ---------- */
export function ProfileScreen({ onReport }) {
  const { user, data, run } = useApp();
  const [senha, setSenha] = useState(false);
  const mine = data.tickets.filter((c) => c.responsavelId === user.id);
  return (
    <div className="space-y-4">
      <section className="bg-white rounded-xl ring-1 ring-slate-200 p-5 text-center">
        <span className={cx('w-16 h-16 rounded-full grid place-items-center text-2xl font-extrabold mx-auto', ROLES[user.perfil].avatar)}>{user.nomeGuerra.replace('Cad. ', '').slice(0, 1)}</span>
        <p className="font-extrabold text-xl text-navy-900 mt-3">{user.nomeGuerra}</p>
        <p className="text-sm text-slate-600">{user.nomeCompleto}</p>
        <p className="text-xs text-slate-500 break-all inline-flex items-center gap-1"><I.Mail size={13} />{user.email}</p><br />
        <span className="inline-block mt-2"><RoleBadge perfil={user.perfil} /></span>
        <div className="grid grid-cols-2 gap-2 mt-4 text-left">
          <div className="rounded-lg bg-amber-50 p-3"><p className="text-2xl font-extrabold text-amber-900 flex items-center justify-between">{mine.filter((c) => c.status !== 'realizado').length}<I.Clock size={20} className="text-amber-500" /></p><p className="text-xs font-semibold text-amber-900">Reparos pendentes</p></div>
          <div className="rounded-lg bg-emerald-50 p-3"><p className="text-2xl font-extrabold text-emerald-800 flex items-center justify-between">{mine.filter((c) => c.status === 'realizado').length}<I.CheckCircle size={20} className="text-emerald-600" /></p><p className="text-xs font-semibold text-emerald-800">Reparos realizados</p></div>
        </div>
      </section>

      {can.reports(user) && (
        <section className="bg-white rounded-xl ring-1 ring-slate-200 border-l-[6px] border-l-gold-400 p-4 space-y-2">
          <p className="font-bold text-graphite-900 flex items-center gap-2"><I.FileChart size={18} className="text-navy-600" />Relatórios</p>
          <p className="text-sm text-slate-500">Relatório padronizado de manutenção por período, para imprimir, salvar em PDF ou enviar.</p>
          <Btn variant="gold" className="w-full" onClick={onReport}><I.FileChart size={18} />Gerar relatório</Btn>
        </section>
      )}

      <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-2">
        <p className="font-bold text-graphite-900 flex items-center gap-2"><I.Lock size={18} className="text-navy-600" />Segurança</p>
        <Btn variant="secondary" className="w-full" onClick={() => setSenha(true)}><I.Lock size={18} />Alterar minha senha</Btn>
      </section>

      <Btn variant="danger" className="w-full" onClick={() => run(() => api.auth.logout())}><I.LogOut size={18} />Sair</Btn>
      <p className="text-center text-sm text-slate-500">{SETTINGS.appTitle} · {SETTINGS.appSubtitle}</p>

      {senha && <NewPasswordSheet onClose={() => setSenha(false)} />}
    </div>
  );
}
