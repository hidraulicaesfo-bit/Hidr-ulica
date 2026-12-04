import { useState, useEffect } from 'react';
import { Btn, EspTag, Field, Gallery, PhotoPicker, StatusChip, Toggle, inputCls } from '../ui';
import { useApp } from '../context';
import { HomeButton, I } from '../icons';
import { DOT, STATUS, statusOf } from '../lib/status';
import { cx, fmtDate, uid } from '../lib/utils';
import { api } from '../lib/api';
import { CONFIG, can, lvl } from '../lib/config';

/* ---------- Detalhe do chamado ---------- */
export function RepairForm({ c, onDone }) {
  const { data, run, user, confirm, toast } = useApp();
  const [obs, setObs] = useState('');
  const [fotos, setFotos] = useState([]);
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const stock = data.materials;
  const byId = (id) => stock.find((m) => m.id === id);

  const totals = rows.reduce((a, r) => (r.materialId ? { ...a, [r.materialId]: (a[r.materialId] || 0) + (Number(r.qtd) || 0) } : a), {});
  const shortage = Object.entries(totals).filter(([id, q]) => byId(id) && q > byId(id).qtd);

  const save = async (concluir) => {
    if (shortage.length) return;
    if (concluir && c.especializada && !obs.trim() && !fotos.length) return toast('Registre a observação ou a foto final do serviço especializado.', 'err');
    if (concluir && !(await confirm({ title: 'Concluir reparo?', message: 'O chamado ficará VERDE (Realizado) e os materiais informados serão baixados do estoque.', confirmLabel: 'Concluir', icon: I.CheckCircle }))) return;
    setBusy(true);
    const ok = await run(() => api.tickets.saveRepair(c.id, { obs, fotosDepois: fotos, materiais: rows, concluir }, user),
      concluir ? 'Reparo concluído — status Verde' : (c.especializada ? 'Ficha salva — segue Roxo (especializada)' : 'Ficha salva — segue Amarelo (pendente)'));
    setBusy(false);
    if (ok) { setObs(''); setFotos([]); setRows([]); onDone && onDone(); }
  };

  return (
    <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-4">
      <h3 className="font-bold text-graphite-900 flex items-center gap-2"><I.Wrench size={18} className="text-navy-600" />Ficha do reparo</h3>
      {c.especializada && (
        <div className="flex items-start gap-2.5 rounded-lg bg-purple-100 text-purple-800 border-l-4 border-purple-500 px-3 py-2.5 text-sm">
          <I.Wrench size={18} className="mt-0.5" />
          <span>Chamado em <b>status Roxo</b>. Quando a equipe especializada resolver, registre a <b>observação e/ou foto final</b> e toque em <b>Marcar como realizado</b>.</span>
        </div>
      )}
      <Field label="Observações" icon={I.Note}>
        <textarea className={cx(inputCls, 'min-h-[90px]')} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="O que foi feito, o que falta, peças necessárias…" />
      </Field>
      <PhotoPicker photos={fotos} setPhotos={setFotos} label="Fotos do reparo (depois)" />

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-graphite-800"><I.PackageMinus size={16} className="text-navy-600" />Materiais utilizados</span>
          <Btn type="button" variant="ghost" size="sm" onClick={() => setRows([...rows, { key: uid(), materialId: '', qtd: 1 }])}><I.Plus size={16} />Adicionar material</Btn>
        </div>
        {!rows.length && <p className="text-xs text-slate-500">Nenhum material selecionado. A baixa no estoque é feita automaticamente ao salvar.</p>}
        <div className="space-y-2">
          {rows.map((r, i) => {
            const m = byId(r.materialId);
            const over = m && totals[r.materialId] > m.qtd;
            return (
              <div key={r.key} className={cx('rounded-lg ring-1 p-2.5', over ? 'ring-red-300 bg-red-50' : 'ring-slate-200 bg-slate-50')}>
                <div className="flex gap-2">
                  <select className={cx(inputCls, 'flex-1 py-2')} value={r.materialId} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, materialId: e.target.value } : x))}>
                    <option value="">Selecione o material…</option>
                    {stock.map((s) => <option key={s.id} value={s.id} disabled={s.qtd <= 0}>{s.nome} — saldo {s.qtd}{s.qtd <= 0 ? ' (sem estoque)' : ''}</option>)}
                  </select>
                  <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="w-11 h-11 grid place-items-center rounded-lg text-slate-500 hover:bg-white shrink-0" aria-label="Remover material"><I.Trash size={18} /></button>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-sm text-slate-600 flex-1 inline-flex items-center gap-1.5"><I.Hash size={14} />Quantidade{m ? ` (${m.unidade})` : ''}</span>
                  <button type="button" className="w-10 h-10 grid place-items-center rounded-lg bg-white ring-1 ring-slate-300" onClick={() => setRows(rows.map((x, j) => j === i ? { ...x, qtd: Math.max(1, (Number(x.qtd) || 1) - 1) } : x))} aria-label="Diminuir"><I.Minus size={16} /></button>
                  <input type="number" inputMode="numeric" min="1" className={cx(inputCls, 'w-16 text-center py-2')} value={r.qtd} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, qtd: e.target.value.replace(/\D/g, '') } : x))} />
                  <button type="button" className="w-10 h-10 grid place-items-center rounded-lg bg-white ring-1 ring-slate-300" onClick={() => setRows(rows.map((x, j) => j === i ? { ...x, qtd: (Number(x.qtd) || 0) + 1 } : x))} aria-label="Aumentar"><I.Plus size={16} /></button>
                </div>
                {over && <p className="text-xs font-semibold text-red-700 mt-1.5 flex items-center gap-1"><I.Alert size={13} />Saldo insuficiente: disponível {m.qtd} {m.unidade}</p>}
              </div>
            );
          })}
        </div>
      </div>

      {shortage.length > 0 && <div className="rounded-lg bg-red-50 ring-1 ring-red-200 p-3 text-sm text-red-800">Ajuste as quantidades: o estoque não pode ficar negativo.</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Btn variant={c.especializada ? 'purple' : 'warn'} disabled={busy || shortage.length > 0} onClick={() => save(false)}>{c.especializada ? <><I.Wrench size={18} />Salvar · manter Roxo</> : <><I.Clock size={18} />Salvar · manter pendente</>}</Btn>
        <Btn variant="success" disabled={busy || shortage.length > 0} onClick={() => save(true)}><I.CheckCircle size={18} />Marcar como realizado</Btn>
      </div>
    </section>
  );
}

export function TicketDetail({ id, onClose, onHome }) {
  const { data, user, run, confirm, userName } = useApp();
  const c = data.tickets.find((x) => x.id === id);
  const [assignee, setAssignee] = useState('');
  const [lightbox, setLightbox] = useState(null);
  useEffect(() => { if (c) setAssignee(c.responsavelId || ''); }, [c && c.responsavelId]);
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  if (!c) return null;

  const st = statusOf(c);
  const isAdmin = can.manageTickets(user);
  const isMaster = can.deleteTicket(user);
  const isResp = c.responsavelId === user.id;
  const canEditEsp = isAdmin || isResp;
  const canRepair = st !== 'realizado' && (isResp || (isAdmin && (c.responsavelId || c.especializada)));
  const activeUsers = data.users.filter((u) => u.status === 'ativo' && (isMaster || u.perfil === 'nivel_3')).sort((a, b) => lvl(b) - lvl(a) || a.nomeGuerra.localeCompare(b.nomeGuerra));
  const histIcon = { criado: I.Plus, atribuido: I.User, obs: I.Note, realizado: I.CheckCircle, especializada: I.Alert, reaberto: I.Reset, material: I.Package, foto: I.Camera };

  return (
    <div className="fixed inset-0 z-30 bg-[#eef1f5] overflow-y-auto">
      <header className="sticky top-0 z-10 text-white" style={{ background: 'linear-gradient(105deg,#05070f 0%,#0a1230 45%,#16255a 100%)', borderBottom: `5px solid ${DOT[st]}` }}>
        <div className="max-w-2xl mx-auto flex items-center gap-1.5 px-2 h-14">
          <button onClick={onClose} className="w-11 h-11 grid place-items-center rounded-lg text-[#E6EAF2] hover:bg-white/10 hover:text-gold-400" aria-label="Voltar"><I.Back size={22} /></button>
          <div className="flex-1 flex items-center gap-2 min-w-0">
            <span className="font-display text-[22px] font-bold shrink-0">Chamado</span>
            <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold truncate', STATUS[st].chip)}>{STATUS[st].label}</span>
          </div>
          <HomeButton onClick={onHome} />
        </div>
      </header>

      <div className="sheet-in max-w-2xl mx-auto p-4 space-y-4 pb-16">
        <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1"><I.Pin size={13} />Local</p>
          <h2 className="text-xl font-extrabold text-navy-900 leading-snug">{c.local}</h2>
          <p className="text-graphite-700 mt-2 whitespace-pre-wrap">{c.descricao}</p>
          <div className="flex flex-wrap gap-1.5 mt-3"><StatusChip c={c} soft />{c.especializada && c.status === 'realizado' && <EspTag />}</div>
          <p className="text-xs text-slate-500 mt-3">Aberto por {userName(c.criadoPor)} em {fmtDate(c.criadoEm)}{c.concluidoEm ? ` · concluído em ${fmtDate(c.concluidoEm)}` : ''}</p>
        </section>

        <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-3">
          <h3 className="font-bold text-graphite-900 flex items-center gap-2"><I.Image size={18} className="text-navy-600" />Fotos · antes e depois</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><p className="text-xs font-bold text-red-700 mb-1.5">ANTES · problema</p><Gallery photos={c.fotosAntes} label="Antes do reparo" onOpen={setLightbox} /></div>
            <div><p className="text-xs font-bold text-emerald-700 mb-1.5">DEPOIS · reparo</p><Gallery photos={c.fotosDepois} label="Depois do reparo" onOpen={setLightbox} /></div>
          </div>
        </section>

        <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-3">
          <h3 className="font-bold text-graphite-900 flex items-center gap-2"><I.User size={18} className="text-navy-600" />Responsável</h3>
          <div className="flex items-center gap-3">
            <span className={cx('w-10 h-10 rounded-full grid place-items-center font-bold', c.responsavelId ? 'bg-navy-100 text-navy-800' : 'bg-red-50 text-red-600')}>
              {c.responsavelId ? userName(c.responsavelId).replace('Cad. ', '').slice(0, 1) : <I.Circle size={20} />}
            </span>
            <span className="font-semibold text-graphite-900">{c.responsavelId ? userName(c.responsavelId) : 'Sem responsável — aguardando atribuição'}</span>
          </div>
          {isAdmin && st !== 'realizado' && (
            <div className="flex gap-2">
              <select className={cx(inputCls, 'flex-1')} value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value="">— Sem responsável —</option>
                {activeUsers.map((u) => <option key={u.id} value={u.id}>{u.nomeGuerra} · Nível {lvl(u)}</option>)}
              </select>
              <Btn disabled={assignee === (c.responsavelId || '')} onClick={() => run(() => api.tickets.assign(c.id, assignee || null, user), c.especializada ? (assignee ? 'Responsável atribuído — segue Roxo (especializada)' : 'Atribuição removida — segue Roxo (especializada)') : (assignee ? 'Responsável atribuído — status Amarelo' : 'Atribuição removida — status Vermelho'))}>{assignee ? <><I.UserPlus size={18} />Atribuir</> : <><I.UserMinus size={18} />Remover</>}</Btn>
            </div>
          )}
          {!isAdmin && !c.responsavelId && CONFIG.CADET_CAN_SELF_ASSIGN && (
            <Btn variant="gold" className="w-full" onClick={() => run(() => api.tickets.assign(c.id, user.id, user), 'Você assumiu este chamado')}><I.UserCheck size={18} />Assumir este chamado</Btn>
          )}
        </section>

        {(canEditEsp && st !== 'realizado') ? (
          <Toggle checked={c.especializada} onChange={(v) => run(() => api.tickets.setEspecializada(c.id, v, user), v ? 'Status alterado para Roxo — necessita de especializada' : (c.responsavelId ? 'Especializada desmarcada — status Amarelo' : 'Especializada desmarcada — status Vermelho'))}
            label="Necessita de especializada" desc={c.especializada ? 'Status Roxo. Desmarque se a equipe interna puder resolver.' : 'Marque se o reparo fugir da alçada interna — o status muda para Roxo.'} />
        ) : null}

        {canRepair && <RepairForm c={c} />}

        {c.materiaisUsados.length > 0 && (
          <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4">
            <h3 className="font-bold text-graphite-900 mb-2 flex items-center gap-2"><I.PackageMinus size={18} className="text-navy-600" />Materiais baixados do estoque</h3>
            <ul className="divide-y divide-slate-100">
              {c.materiaisUsados.map((m, i) => (
                <li key={i} className="py-2 flex items-center gap-3 text-sm">
                  <span className="flex-1">{m.nome}</span>
                  <span className="font-bold tabular-nums whitespace-nowrap">−{m.qtd}</span>
                  <span className="text-xs text-slate-500 whitespace-nowrap">{userName(m.autorId)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4">
          <h3 className="font-bold text-graphite-900 mb-3 flex items-center gap-2"><I.History size={18} />Histórico</h3>
          <ol className="relative border-l-2 border-slate-200 ml-3 space-y-4">
            {[...c.historico].reverse().map((h) => {
              const Ico = histIcon[h.tipo] || I.Note;
              return (
                <li key={h.id} className="ml-5">
                  <span className={cx('absolute -left-[13px] w-6 h-6 rounded-full grid place-items-center ring-4 ring-white',
                    h.tipo === 'realizado' ? 'bg-emerald-600 text-white' : h.tipo === 'especializada' ? 'bg-purple-600 text-white' : h.tipo === 'atribuido' ? 'bg-amber-400 text-amber-950' : 'bg-navy-100 text-navy-700')}><Ico size={12} /></span>
                  <p className="text-sm text-graphite-900">{h.texto}</p>
                  <p className="text-xs text-slate-500">{userName(h.autorId)} · {fmtDate(h.em)}</p>
                </li>
              );
            })}
          </ol>
        </section>

        {isAdmin && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {st === 'realizado' && <Btn variant="secondary" onClick={() => run(() => api.tickets.reopen(c.id, user), 'Chamado reaberto')}><I.Reset size={18} />Reabrir chamado</Btn>}
            {isMaster && <Btn variant="secondary" className="!text-red-700" onClick={async () => {
              if (await confirm({ title: 'Excluir chamado?', message: 'O chamado e suas fotos serão removidos. Materiais já baixados não retornam ao estoque.', confirmLabel: 'Excluir', danger: true })) {
                const ok = await run(() => api.tickets.remove(c.id, user), 'Chamado excluído'); if (ok) onClose();
              }
            }}><I.Trash size={18} />Excluir chamado</Btn>}
          </div>
        )}
      </div>

      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 grid place-items-center p-4" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="Foto ampliada" className="max-w-full max-h-full rounded-lg" />
          <button className="absolute top-4 right-4 w-11 h-11 grid place-items-center rounded-full bg-white/15 text-white" aria-label="Fechar"><I.X size={22} /></button>
        </div>
      )}
    </div>
  );
}

