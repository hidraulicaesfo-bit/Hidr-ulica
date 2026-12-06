import { useState } from 'react';
import { Btn, Empty, Field, Notice, Sheet, inputCls } from '../ui';
import { useApp } from '../context';
import { I } from '../icons';
import { cx, fmtDate, norm } from '../lib/utils';
import { api } from '../lib/api';
import { SETTINGS, can } from '../lib/config';

/* ---------- Estoque ---------- */
export function StockScreen() {
  const { data, user, run, confirm, userName } = useApp();
  const isAdmin = can.manageStock(user);
  const isMaster = can.editStockItem(user);
  const canDelete = can.deleteStock(user);
  const [q, setQ] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [modal, setModal] = useState(null); // {type:'new'|'edit'|'in', item}
  const [form, setForm] = useState({ nome: '', unidade: 'un', qtd: '' });
  const low = (m) => m.qtd <= SETTINGS.lowStock;
  const lowCount = data.materials.filter(low).length;
  const list = data.materials
    .filter((m) => (!onlyLow || low(m)) && (!q || norm(m.nome).includes(norm(q))))
    .sort((a, b) => (low(b) - low(a)) || a.nome.localeCompare(b.nome));

  const open = (type, item) => { setModal({ type, item }); setForm(type === 'new' ? { nome: '', unidade: 'un', qtd: '' } : type === 'edit' ? { nome: item.nome, unidade: item.unidade, qtd: String(item.qtd) } : { qtd: '' }); };
  const submit = async () => {
    let ok;
    if (modal.type === 'new') ok = await run(() => api.stock.create({ ...form, qtd: form.qtd === '' ? 0 : form.qtd }, user), 'Material cadastrado');
    if (modal.type === 'edit') ok = await run(() => api.stock.update(modal.item.id, form, user), 'Material atualizado');
    if (modal.type === 'in') ok = await run(() => api.stock.entrada(modal.item.id, form.qtd, user), 'Entrada registrada');
    if (ok) setModal(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[32px] leading-none font-bold text-graphite-900 flex items-center gap-2"><I.Package size={26} className="text-navy-700" />Estoque</h2>
          <p className="text-sm text-slate-500">{data.materials.length} materiais hidráulicos</p>
        </div>
        {isAdmin && <Btn size="sm" variant="gold" onClick={() => open('new')}><I.PackagePlus size={16} />Novo</Btn>}
      </div>

      {lowCount > 0 && (
        <Notice tone="gold" active={onlyLow} onClick={() => setOnlyLow(!onlyLow)}>
          <I.Alert size={20} className="text-orange-600 shrink-0 mt-0.5" />
          <span className="flex-1"><b>{lowCount}</b> item(ns) com <b>estoque baixo</b> (≤ {SETTINGS.lowStock}). <span className="text-navy-700 underline">{onlyLow ? 'Mostrar todos' : 'Ver só esses'}</span></span>
        </Notice>
      )}

      <div className="relative">
        <I.Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className={cx(inputCls, 'pl-10')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar material" />
      </div>

      <div className="space-y-2.5">
        {list.map((m) => (
          <div key={m.id} className={cx('bg-white rounded-xl ring-1 p-3.5', m.qtd === 0 ? 'ring-red-300' : low(m) ? 'ring-orange-300' : 'ring-slate-200')}>
            <div className="flex items-center gap-3">
              <span className={cx('w-11 h-11 rounded-lg grid place-items-center shrink-0', m.qtd === 0 ? 'bg-red-50 text-red-600' : low(m) ? 'bg-orange-50 text-orange-600' : 'bg-navy-50 text-navy-600')}>{m.qtd === 0 ? <I.Circle size={20} /> : low(m) ? <I.Alert size={20} /> : <I.Package size={20} />}</span>
              <div className="flex-1">
                <p className="font-bold text-graphite-900 leading-tight">{m.nome}</p>
                {m.qtd === 0 ? <p className="text-xs font-bold text-red-600 mt-0.5">Sem estoque</p>
                  : low(m) ? <p className="text-xs font-bold text-orange-600 mt-0.5">Estoque baixo</p>
                  : <p className="text-xs text-slate-500 mt-0.5">Em estoque</p>}
              </div>
              <div className="text-right whitespace-nowrap">
                <span className={cx('text-2xl font-extrabold tabular-nums', m.qtd === 0 ? 'text-red-600' : low(m) ? 'text-orange-600' : 'text-navy-900')}>{m.qtd}</span>
                <span className="text-xs text-slate-500 ml-1">{m.unidade}</span>
              </div>
            </div>
            {isAdmin && (
              <div className={cx('grid gap-2 mt-3', canDelete ? 'grid-cols-3' : 'grid-cols-2')}>
                <Btn size="sm" variant="secondary" onClick={() => open('in', m)}><I.PackagePlus size={15} />Entrada</Btn>
                <Btn size="sm" variant="secondary" onClick={() => open('edit', m)}>{isMaster ? <><I.Pencil size={15} />Editar</> : <><I.Hash size={15} />Ajustar</>}</Btn>
                {canDelete && <Btn size="sm" variant="secondary" className="!text-red-700" onClick={async () => {
                  if (await confirm({ title: `Excluir ${m.nome}?`, message: 'O material sai da lista de estoque. O histórico dos chamados é mantido.', confirmLabel: 'Excluir', danger: true })) run(() => api.stock.remove(m.id, user), 'Material excluído');
                }}><I.Trash size={15} />Excluir</Btn>}
              </div>
            )}
          </div>
        ))}
        {!list.length && <Empty icon={I.Package} title="Nenhum material" text={isAdmin ? 'Cadastre o primeiro material no botão Novo.' : 'Nenhum item corresponde à busca.'} />}
      </div>

      {isAdmin && data.moves.length > 0 && (
        <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4">
          <h3 className="font-bold text-graphite-900 mb-2 flex items-center gap-2"><I.History size={18} />Últimas movimentações</h3>
          <ul className="divide-y divide-slate-100">
            {data.moves.slice(0, 12).map((mv) => (
              <li key={mv.id} className="py-2 flex items-center gap-3 text-sm">
                <span className={cx('w-7 h-7 rounded-full grid place-items-center shrink-0', mv.delta > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700')}>{mv.delta > 0 ? <I.Up size={14} /> : <I.Down size={14} />}</span>
                <span className="flex-1"><span className="font-semibold">{mv.nome}</span><span className="block text-xs text-slate-500">{mv.motivo} · {userName(mv.autorId)} · {fmtDate(mv.em)}</span></span>
                <span className={cx('font-bold tabular-nums whitespace-nowrap', mv.delta > 0 ? 'text-emerald-700' : 'text-red-700')}>{mv.delta > 0 ? '+' : '−'}{Math.abs(mv.delta)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {modal && (
        <Sheet title={modal.type === 'new' ? 'Novo material' : modal.type === 'edit' ? (isMaster ? 'Editar material' : `Ajustar · ${modal.item.nome}`) : `Entrada · ${modal.item.nome}`} onClose={() => setModal(null)}
          footer={<><Btn variant="secondary" className="flex-1" onClick={() => setModal(null)}><I.X size={18} />Cancelar</Btn><Btn className="flex-1" variant={modal.type === 'in' ? 'gold' : 'primary'} onClick={submit}>{modal.type === 'in' ? <><I.PackagePlus size={18} />Registrar entrada</> : <><I.Save size={18} />Salvar</>}</Btn></>}>
          {modal.type !== 'in' && <>
            <Field label="Nome do material" icon={I.Tag} hint={modal.type === 'edit' && !isMaster ? 'Somente o Nível 1 altera nome e unidade.' : null}><input className={cx(inputCls, modal.type === 'edit' && !isMaster && 'bg-slate-50 text-slate-500')} disabled={modal.type === 'edit' && !isMaster} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder='Ex.: Registro de gaveta 3/4"' /></Field>
            <Field label="Unidade" icon={I.Package}><input className={cx(inputCls, modal.type === 'edit' && !isMaster && 'bg-slate-50 text-slate-500')} disabled={modal.type === 'edit' && !isMaster} value={form.unidade} onChange={(e) => setForm({ ...form, unidade: e.target.value })} placeholder="un, rolo, kit, m…" /></Field>
          </>}
          <Field icon={modal.type === 'in' ? I.PackagePlus : I.Hash} label={modal.type === 'new' ? 'Quantidade inicial' : modal.type === 'edit' ? 'Quantidade em estoque (ajuste)' : 'Quantidade recebida'}
            hint={modal.type === 'in' ? `Saldo atual: ${modal.item.qtd} ${modal.item.unidade}` : modal.type === 'edit' ? 'Use para corrigir após inventário. Para compras, prefira "Entrada".' : null}>
            <input type="number" inputMode="numeric" min="0" className={inputCls} value={form.qtd} onChange={(e) => setForm({ ...form, qtd: e.target.value.replace(/\D/g, '') })} />
          </Field>
        </Sheet>
      )}
    </div>
  );
}

