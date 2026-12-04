import { useState, useMemo } from 'react';
import { Btn, Empty, EspTag, StatusChip, inputCls } from '../ui';
import { useApp } from '../context';
import { I } from '../icons';
import { ORDER, STATUS, statusOf } from '../lib/status';
import { ago, cx, norm } from '../lib/utils';
import { can } from '../lib/config';

/* ---------- Lista de chamados ---------- */
export function TicketCard({ c, onOpen }) {
  const { userName } = useApp();
  const st = STATUS[statusOf(c)];
  const nFotos = c.fotosAntes.length + c.fotosDepois.length;
  return (
    <button onClick={onOpen} className="w-full text-left bg-white rounded-xl shadow-sm ring-1 ring-slate-200 overflow-hidden flex hover:ring-navy-300 transition">
      <span className={cx('w-2 shrink-0', st.bar)} aria-hidden="true" />
      <div className="p-3.5 flex-1">
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <p className="font-bold text-graphite-900 flex items-center gap-1.5"><I.Pin size={15} className="text-navy-500 shrink-0" /><span className="truncate">{c.local}</span></p>
            <p className="text-sm text-slate-600 line-clamp-2 mt-0.5">{c.descricao}</p>
          </div>
          <I.Chevron size={18} className="text-slate-400 mt-0.5 shrink-0" />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2.5"><StatusChip c={c} />{c.especializada && c.status === 'realizado' && <EspTag />}</div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-xs text-slate-500">
          <span className="flex items-center gap-1"><I.User size={13} />{c.responsavelId ? userName(c.responsavelId) : 'Sem responsável'}</span>
          {nFotos > 0 && <span className="flex items-center gap-1"><I.Image size={13} />{nFotos}</span>}
          <span className="flex items-center gap-1 whitespace-nowrap"><I.Clock size={13} />{ago(c.criadoEm)}</span>
        </div>
      </div>
    </button>
  );
}

export function TicketsScreen({ onOpen, onNew }) {
  const { data, user } = useApp();
  const isAdmin = can.manageTickets(user);
  const [filter, setFilter] = useState('todos');
  const [scope, setScope] = useState(isAdmin ? 'todos' : 'meus');
  const [q, setQ] = useState('');

  const base = useMemo(() => data.tickets.filter((c) =>
    scope === 'todos' ? true : scope === 'meus' ? c.responsavelId === user.id : c.criadoPor === user.id
  ), [data.tickets, scope, user.id]);

  const counts = useMemo(() => ({
    aberto: base.filter((c) => statusOf(c) === 'aberto').length,
    pendente: base.filter((c) => statusOf(c) === 'pendente').length,
    realizado: base.filter((c) => statusOf(c) === 'realizado').length,
    especializada: base.filter((c) => statusOf(c) === 'especializada').length,
  }), [base]);

  const list = useMemo(() => base
    .filter((c) => filter === 'todos' ? true : statusOf(c) === filter)
    .filter((c) => !q || norm(c.local).includes(norm(q)) || norm(c.descricao).includes(norm(q)))
    .sort((a, b) => ORDER[statusOf(a)] - ORDER[statusOf(b)] || (b.especializada - a.especializada) || b.criadoEm.localeCompare(a.criadoEm)),
  [base, filter, q]);

  const tiles = [
    ['aberto', 'Sem atribuição', counts.aberto, 'bg-red-600 text-white'],
    ['pendente', 'Pendentes', counts.pendente, 'bg-amber-400 text-amber-950'],
    ['especializada', 'Especializada', counts.especializada, 'bg-purple-600 text-white'],
    ['realizado', 'Realizados', counts.realizado, 'bg-emerald-600 text-white'],
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {tiles.map(([k, l, n, cls]) => {
          const TI = STATUS[k].Icon;
          return (
          <button key={k} onClick={() => setFilter(filter === k ? 'todos' : k)}
            className={cx('rounded-xl p-2.5 sm:p-3 text-left transition', cls, filter === k ? 'ring-4 ring-gold-400 ring-offset-1' : 'opacity-95')}>
            <span className="flex items-start justify-between gap-1"><span className="font-display text-[30px] sm:text-[34px] leading-none font-bold">{n}</span><TI size={18} className="opacity-90 mt-0.5" /></span>
            <span className="block text-[11px] sm:text-xs font-semibold mt-1.5 leading-tight">{l}</span>
          </button>
          );
        })}
      </div>

      <div className="relative">
        <I.Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className={cx(inputCls, 'pl-10')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por local (ex.: Box 3, 2º andar)" />
      </div>

      <div className="flex gap-2 overflow-x-auto noscroll -mx-4 px-4">
        {[['todos', 'Todos', I.List], ['meus', 'Atribuídos a mim', I.UserCheck], ['abertos', 'Abertos por mim', I.Pencil]].map(([k, l, Ico]) => (
          <button key={k} onClick={() => setScope(k)} className={cx('shrink-0 inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full text-sm font-semibold ring-1', scope === k ? 'bg-navy-800 text-gold-300 ring-navy-800' : 'bg-white text-graphite-700 ring-slate-300')}><Ico size={15} />{l}</button>
        ))}
        <span className="w-px bg-slate-300 shrink-0 my-1" />
        {[['todos', 'Qualquer status', I.List, 'text-navy-600'], ['aberto', 'Vermelho', I.Circle, 'text-red-600'], ['pendente', 'Amarelo', I.Clock, 'text-amber-500'], ['especializada', 'Roxo', I.Wrench, 'text-purple-600'], ['realizado', 'Verde', I.CheckCircle, 'text-emerald-600']].map(([k, l, Ico, col]) => (
          <button key={k} onClick={() => setFilter(k)} className={cx('shrink-0 inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full text-sm font-semibold ring-1', filter === k ? 'bg-gold-400 text-navy-900 ring-gold-500' : 'bg-white text-graphite-700 ring-slate-300')}><Ico size={15} className={filter === k ? '' : col} />{l}</button>
        ))}
      </div>

      <div className="space-y-2.5">
        {list.map((c) => <TicketCard key={c.id} c={c} onOpen={() => onOpen(c.id)} />)}
        {!list.length && (
          <div>
            <Empty icon={I.List} title="Nenhum chamado encontrado" text={scope === 'meus' ? 'Não há chamados atribuídos a você com esses filtros.' : 'Ajuste os filtros ou abra um novo chamado.'} />
            <div className="text-center"><Btn variant="gold" onClick={onNew}><I.Plus size={18} />Novo chamado</Btn></div>
          </div>
        )}
      </div>
    </div>
  );
}

