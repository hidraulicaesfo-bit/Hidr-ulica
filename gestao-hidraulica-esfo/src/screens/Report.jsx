import { useState, useEffect, useRef } from 'react';
import { Btn, Empty, Field, Logo, Sheet, inputCls } from '../ui';
import { useApp } from '../context';
import { HomeButton, I } from '../icons';
import { DOC_BADGE, DOT, ORDER, STATUS_DOC, statusOf } from '../lib/status';
import { cx, fmtDate } from '../lib/utils';
import { SETTINGS } from '../lib/config';

/* ---------- Relatórios (Níveis 1 e 2) ---------- */
export const pad2 = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const parseYmd = (s, endOfDay) => { const [y, m, d] = s.split('-').map(Number); return endOfDay ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d); };
export const fmtDay = (iso) => iso ? new Date(iso).toLocaleDateString('pt-BR') : '—';
export const fmtYmd = (s) => parseYmd(s).toLocaleDateString('pt-BR');
export const shortText = (s, n = 90) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

export const PERIOD_PRESETS = [
  { k: '7d', l: 'Últimos 7 dias', get: () => { const s = new Date(); s.setDate(s.getDate() - 6); return [ymd(s), ymd(new Date())]; } },
  { k: 'mes', l: 'Este mês', get: () => { const e = new Date(); return [ymd(new Date(e.getFullYear(), e.getMonth(), 1)), ymd(e)]; } },
  { k: '30d', l: 'Últimos 30 dias', get: () => { const s = new Date(); s.setDate(s.getDate() - 29); return [ymd(s), ymd(new Date())]; } },
];

/** Um chamado entra no período se foi aberto, atualizado ou concluído dentro dele. */
export function buildReport(tickets, from, to) {
  const a = parseYmd(from), b = parseYmd(to, true);
  const inRange = (iso) => { if (!iso) return false; const t = new Date(iso); return t >= a && t <= b; };
  const list = tickets
    .filter((c) => inRange(c.criadoEm) || inRange(c.concluidoEm) || c.historico.some((h) => inRange(h.em)))
    .sort((x, y) => x.criadoEm.localeCompare(y.criadoEm));
  const esp = list.filter((c) => statusOf(c) === 'especializada');
  const pend = list.filter((c) => ['aberto', 'pendente'].includes(statusOf(c))).sort((x, y) => ORDER[statusOf(x)] - ORDER[statusOf(y)] || x.criadoEm.localeCompare(y.criadoEm));
  const res = list.filter((c) => c.status === 'realizado').sort((x, y) => (x.concluidoEm || '').localeCompare(y.concluidoEm || ''));
  const tot = {};
  res.forEach((c) => c.materiaisUsados.forEach((m) => { tot[m.nome] = (tot[m.nome] || 0) + m.qtd; }));
  return { from, to, list, esp, pend, res, materiais: Object.entries(tot).sort((x, y) => y[1] - x[1]) };
}
export const matsOf = (c) => {
  const t = {}; c.materiaisUsados.forEach((m) => { t[m.nome] = (t[m.nome] || 0) + m.qtd; });
  return Object.entries(t);
};
export const docNumber = (d) => `${d.getFullYear()}/${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}`;
export function reportText(rep, meta, userName) {
  const L = [];
  L.push('*RELATÓRIO DE MANUTENÇÃO HIDRÁULICA*');
  L.push('Bloco EsFO / PMPR');
  L.push(`Período: ${fmtYmd(rep.from)} a ${fmtYmd(rep.to)}`);
  L.push(`Emitido em ${fmtDate(meta.emitidoEm)} por ${meta.emissor}`);
  L.push('');
  L.push('*RESUMO*');
  L.push(`• Chamados no período: ${rep.list.length}`);
  L.push(`• Resolvidos: ${rep.res.length}`);
  L.push(`• Pendências: ${rep.pend.length}`);
  L.push(`• Necessitam de especializada: ${rep.esp.length}`);
  L.push('');
  L.push(`*1. REPARO ESPECIALIZADO — ROXO (${rep.esp.length})*`);
  if (!rep.esp.length) L.push('Nenhum no período.');
  rep.esp.forEach((c) => L.push(`• [ROXO] ${c.local} — ${shortText(c.descricao)} (aberto ${fmtDay(c.criadoEm)}${c.responsavelId ? ` · Acomp.: ${userName(c.responsavelId)}` : ''})`));
  L.push('');
  L.push(`*2. PENDÊNCIAS (${rep.pend.length})*`);
  if (!rep.pend.length) L.push('Nenhuma pendência.');
  rep.pend.forEach((c) => L.push(`• [${statusOf(c) === 'aberto' ? 'VERMELHO · sem atribuição' : 'AMARELO · em andamento'}] ${c.local} — ${shortText(c.descricao)}${c.responsavelId ? ` · Resp.: ${userName(c.responsavelId)}` : ''}`));
  L.push('');
  L.push(`*3. RESOLVIDOS (${rep.res.length})*`);
  if (!rep.res.length) L.push('Nenhum reparo concluído.');
  rep.res.forEach((c) => {
    const m = matsOf(c);
    L.push(`• ${c.local} — ${shortText(c.descricao)} · ${userName(c.responsavelId)} · concluído ${fmtDay(c.concluidoEm)}${m.length ? ` · Materiais: ${m.map(([n, q]) => `${q}× ${n}`).join(', ')}` : ''}`);
  });
  if (rep.materiais.length) {
    L.push('');
    L.push('*CONSUMO DE MATERIAIS*');
    rep.materiais.forEach(([n, q]) => L.push(`• ${n}: ${q}`));
  }
  L.push('');
  L.push(`Doc. nº ${meta.numero}`);
  return L.join('\n');
}

export function DocSection({ n, title, count, tone, children }) {
  return (
    <section className="mt-6">
      <h3 className="flex flex-wrap items-end gap-x-2 border-b-2 pb-1 mb-2" style={{ borderColor: tone }}>
        <span className="font-display text-[17px] font-bold uppercase text-navy-900">Seção {n} — {title}</span>
        <span className="ml-auto text-[12px] font-bold text-slate-600 whitespace-nowrap">{count} registro(s)</span>
      </h3>
      {children}
    </section>
  );
}
export const DocEmpty = ({ children }) => <p className="text-[13px] italic text-slate-500 py-2">{children}</p>;

export function ReportDoc({ rep, meta }) {
  const { userName } = useApp();
  const ind = [
    ['Chamados no período', rep.list.length, '#111d44'],
    ['Resolvidos', rep.res.length, '#059669'],
    ['Pendências', rep.pend.length, '#d97706'],
    ['Necessitam especializada', rep.esp.length, '#9333ea'],
  ];
  const Item = ({ i, c, children }) => (
    <li className="avoid-break flex gap-3 py-2.5 border-b border-slate-200 last:border-0">
      <span className="text-[12px] font-bold text-slate-500 w-5 shrink-0 pt-0.5 tabular-nums">{i + 1}.</span>
      <div className="flex-1 text-[13px] leading-snug">
        <p className="font-bold text-graphite-900 flex flex-wrap items-center gap-x-2">
          {c.local}
          <span className={cx('inline-flex items-center gap-1 text-[11px] font-bold border rounded-full px-2 py-0.5', DOC_BADGE[statusOf(c)])}>
            {statusOf(c) === 'especializada' ? <I.Wrench size={11} /> : <span className="w-2 h-2 rounded-full inline-block" style={{ background: DOT[statusOf(c)] }} />}{STATUS_DOC[statusOf(c)]}
          </span>
          {c.especializada && c.status === 'realizado' && <span className="inline-flex items-center gap-1 text-[11px] font-bold border rounded-full px-2 py-0.5 bg-purple-100 text-purple-800 border-purple-500"><I.Wrench size={11} />Via especializada</span>}
        </p>
        <p className="text-graphite-700 mt-0.5">{c.descricao}</p>
        <p className="text-[12px] text-slate-600 mt-1">{children}</p>
      </div>
    </li>
  );

  return (
    <article id="report-doc" className="bg-white text-graphite-900 mx-auto w-full max-w-[210mm] shadow-xl ring-1 ring-slate-200 px-5 py-7 sm:px-[16mm] sm:py-[14mm]">
      <header className="flex items-center gap-4 border-b-[3px] border-navy-800 pb-3">
        <Logo height={70} />
        <div className="flex-1">
          <p className="text-[11px] font-semibold text-slate-600 leading-tight">Polícia Militar do Paraná<br />Escola de Formação de Oficiais</p>
          <h2 className="font-display text-[20px] sm:text-[23px] leading-tight font-bold text-navy-900 mt-1">RELATÓRIO DE MANUTENÇÃO HIDRÁULICA — BLOCO EsFO / PMPR</h2>
        </div>
      </header>
      <div className="h-1 bg-gold-400" />

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[13px] mt-3">
        <div className="flex gap-2"><dt className="font-bold">Período:</dt><dd>{fmtYmd(rep.from)} a {fmtYmd(rep.to)}</dd></div>
        <div className="flex gap-2"><dt className="font-bold">Documento nº:</dt><dd>{meta.numero}</dd></div>
        <div className="flex gap-2"><dt className="font-bold">Emissão:</dt><dd>{fmtDate(meta.emitidoEm)}</dd></div>
        <div className="flex gap-2"><dt className="font-bold">Emitido por:</dt><dd>{meta.emissor} ({meta.emissorCompleto})</dd></div>
      </dl>

      <section className="mt-5 avoid-break">
        <h3 className="font-display text-[17px] font-bold uppercase text-navy-900 border-b-2 border-navy-800 pb-1 mb-2">Resumo quantitativo</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-300">
          {ind.map(([l, v, col], i) => (
            <div key={l} className={cx('p-3', i % 2 === 1 && 'border-l border-slate-300', i >= 2 && 'border-t sm:border-t-0 border-slate-300', i === 2 && 'sm:border-l')}>
              <p className="font-display text-[34px] leading-none font-bold tabular-nums" style={{ color: col }}>{v}</p>
              <p className="text-[11.5px] font-semibold text-slate-700 mt-1 leading-tight">{l}</p>
            </div>
          ))}
        </div>
      </section>

      <DocSection n={1} title="Atividades que necessitam de reparo especializado" count={rep.esp.length} tone="#9333ea">
        {rep.esp.length ? (
          <ol className="bg-purple-100/60 border-l-4 border-purple-500 px-3">
            {rep.esp.map((c, i) => <Item key={c.id} i={i} c={c}>Aberto em {fmtDay(c.criadoEm)} · Acompanhamento: {c.responsavelId ? userName(c.responsavelId) : 'não atribuído'}</Item>)}
          </ol>
        ) : <DocEmpty>Nenhum chamado em status Roxo no período.</DocEmpty>}
      </DocSection>

      <DocSection n={2} title="Pendências (sem atribuição e em andamento)" count={rep.pend.length} tone="#d97706">
        {rep.pend.length ? (
          <ol>{rep.pend.map((c, i) => <Item key={c.id} i={i} c={c}>Aberto em {fmtDay(c.criadoEm)} · Responsável: {c.responsavelId ? userName(c.responsavelId) : 'não atribuído'}</Item>)}</ol>
        ) : <DocEmpty>Não há pendências no período.</DocEmpty>}
      </DocSection>

      <DocSection n={3} title="Problemas resolvidos" count={rep.res.length} tone="#059669">
        {rep.res.length ? (
          <ol>{rep.res.map((c, i) => {
            const m = matsOf(c);
            return <Item key={c.id} i={i} c={c}>Responsável: {userName(c.responsavelId)} · Concluído em {fmtDay(c.concluidoEm)}<br />Materiais: {m.length ? m.map(([n, q]) => `${q}× ${n}`).join('; ') : 'nenhum material baixado'}</Item>;
          })}</ol>
        ) : <DocEmpty>Nenhum reparo concluído no período.</DocEmpty>}
        {rep.materiais.length > 0 && (
          <table className="w-full mt-3 text-[12.5px] border border-slate-300 avoid-break">
            <thead><tr className="bg-slate-100"><th className="text-left font-bold px-2 py-1.5">Consumo total de materiais no período</th><th className="text-right font-bold px-2 py-1.5 w-24">Qtd.</th></tr></thead>
            <tbody>{rep.materiais.map(([n, q]) => <tr key={n} className="border-t border-slate-200"><td className="px-2 py-1.5">{n}</td><td className="px-2 py-1.5 text-right tabular-nums">{q}</td></tr>)}</tbody>
          </table>
        )}
      </DocSection>

      <footer className="avoid-break mt-14">
        <p className="text-[13px]">Quartel em ______________________, ____ de ______________ de ________.</p>
        <div className="mt-14 mx-auto max-w-[95mm] text-center">
          <div className="border-t border-graphite-900 pt-1.5">
            <p className="text-[13px] font-bold">{meta.emissorCompleto}</p>
            <p className="text-[12px]">Cadete Gerente / Chefe de Manutenção</p>
          </div>
        </div>
        <p className="text-[10.5px] text-slate-500 mt-10 border-t border-slate-200 pt-2">Documento gerado pelo sistema {SETTINGS.appTitle} — {SETTINGS.appSubtitle} · Doc. nº {meta.numero}</p>
      </footer>
    </article>
  );
}

export function ReportScreen({ onClose, onHome }) {
  const { data, user, userName, toast } = useApp();
  const [preset, setPreset] = useState('mes');
  const [[from, to], setRange] = useState(PERIOD_PRESETS[1].get());
  const [out, setOut] = useState(null); // { rep, meta, key }
  const [copyText, setCopyText] = useState(null);
  const [printHint, setPrintHint] = useState(false);
  const [copied, setCopied] = useState(false);
  const docRef = useRef();
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);

  const invalid = !from || !to || from > to;
  const stale = out && out.key !== from + '|' + to;

  const generate = () => {
    if (invalid) return toast('A data inicial deve ser anterior ou igual à data final.', 'err');
    const now = new Date();
    setOut({ key: from + '|' + to, rep: buildReport(data.tickets, from, to),
      meta: { emitidoEm: now.toISOString(), numero: docNumber(now), emissor: user.nomeGuerra, emissorCompleto: user.nomeCompleto } });
    setTimeout(() => docRef.current && docRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  const doPrint = () => {
    try { window.print(); } catch (e) {}
    setPrintHint(true);
  };
  const doCopy = async () => {
    const txt = reportText(out.rep, out.meta, userName);
    try { await navigator.clipboard.writeText(txt); toast('Relatório copiado — cole no WhatsApp ou e-mail'); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch (e) { setCopyText(txt); }
  };

  return (
    <div className="report-layer fixed inset-0 z-30 bg-[#e5e7eb] overflow-y-auto">
      <header className="no-print sticky top-0 z-10 hdr text-white">
        <div className="max-w-3xl mx-auto flex items-center gap-2 px-2 h-14">
          <button onClick={onClose} className="w-11 h-11 grid place-items-center rounded-lg text-[#E6EAF2] hover:bg-white/10 hover:text-gold-400" aria-label="Voltar"><I.Back size={22} /></button>
          <span className="font-display text-[24px] font-bold flex-1 truncate">Relatórios</span>
          {out && !stale && <>
            <Btn size="sm" variant="gold" onClick={doPrint} aria-label="Imprimir ou salvar PDF"><I.Printer size={16} /><span className="hidden min-[400px]:inline">Imprimir / PDF</span></Btn>
            <Btn size="sm" variant="secondary" onClick={doCopy} aria-label="Copiar texto">{copied ? <I.Check size={16} className="text-emerald-600" /> : <I.Copy size={16} />}<span className="hidden min-[400px]:inline">{copied ? 'Copiado' : 'Copiar texto'}</span></Btn>
          </>}
          <HomeButton onClick={onHome} />
        </div>
      </header>

      <div className="rep-wrap max-w-3xl mx-auto p-4 space-y-4 pb-16">
        <section className="no-print bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-4">
          <div>
            <h2 className="font-display text-[26px] leading-none font-bold text-graphite-900 flex items-center gap-2"><I.Calendar size={22} className="text-navy-700" />Período do relatório</h2>
            <p className="text-sm text-slate-500 mt-1">Entram os chamados abertos, atualizados ou concluídos dentro do intervalo.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PERIOD_PRESETS.map((p) => (
              <button key={p.k} onClick={() => { setPreset(p.k); setRange(p.get()); }}
                className={cx('inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full text-sm font-semibold ring-1', preset === p.k ? 'bg-navy-800 text-gold-300 ring-navy-800' : 'bg-white text-graphite-700 ring-slate-300')}><I.Calendar size={15} />{p.l}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Data inicial" icon={I.Calendar}><input type="date" className={inputCls} value={from} max={to || undefined} onChange={(e) => { setPreset(null); setRange([e.target.value, to]); }} /></Field>
            <Field label="Data final" icon={I.Calendar}><input type="date" className={inputCls} value={to} min={from || undefined} onChange={(e) => { setPreset(null); setRange([from, e.target.value]); }} /></Field>
          </div>
          {invalid && <p className="text-sm font-semibold text-red-700">Informe um intervalo válido (data inicial ≤ data final).</p>}
          <Btn variant="gold" className="w-full" disabled={invalid} onClick={generate}><I.FileChart size={18} />{out ? 'Gerar novamente' : 'Gerar relatório'}</Btn>
          {stale && <p className="text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2">O período mudou. Gere novamente para atualizar o documento.</p>}
          {printHint && (
            <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 ring-1 ring-slate-200">
              Na janela de impressão, escolha <b>Salvar como PDF</b> como destino. No celular, se nada abrir, use o menu do navegador → <b>Compartilhar</b> → <b>Imprimir</b>.
            </p>
          )}
        </section>

        <div ref={docRef} className={cx(stale && 'opacity-50')}>
          {out ? <ReportDoc rep={out.rep} meta={out.meta} />
            : <div className="no-print"><Empty icon={I.FileText} title="Nenhum relatório gerado" text="Escolha o período acima e toque em Gerar relatório." /></div>}
        </div>
      </div>

      {copyText && (
        <Sheet title="Copiar texto do relatório" onClose={() => setCopyText(null)} footer={<Btn className="flex-1" onClick={() => setCopyText(null)}><I.X size={18} />Fechar</Btn>}>
          <p className="text-sm text-slate-600">A cópia automática foi bloqueada aqui. Toque no texto, selecione tudo e copie.</p>
          <textarea readOnly className={cx(inputCls, 'min-h-[260px] font-mono text-[13px]')} value={copyText} onFocus={(e) => e.target.select()} />
        </Sheet>
      )}
    </div>
  );
}

