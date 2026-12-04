import { useState } from 'react';
import { Btn, Field, Logo, RoleBadge, inputCls } from '../ui';
import { useApp } from '../context';
import { I } from '../icons';
import { cx, norm } from '../lib/utils';
import { api } from '../lib/api';
import { SETTINGS } from '../lib/config';

/* ---------- Configurações do App (somente Nível 1) ---------- */
export function ChipList({ items, onRemove, prefix = '' }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <span key={it} className="inline-flex items-center gap-1 rounded-full bg-navy-50 text-navy-800 ring-1 ring-navy-200 pl-3 pr-1 py-1 text-sm font-semibold">
          {prefix}{it}
          <button type="button" onClick={() => onRemove(it)} className="w-7 h-7 grid place-items-center rounded-full hover:bg-white" aria-label={`Remover ${it}`}><I.X size={14} /></button>
        </span>
      ))}
      {!items.length && <span className="text-sm text-slate-500">Nenhum item.</span>}
    </div>
  );
}

export function ConfigScreen() {
  const { run, confirm, user, toast } = useApp();
  const fromSettings = () => ({ ...SETTINGS, emailDomains: [...SETTINGS.emailDomains], locais: [...SETTINGS.locais], lowStock: String(SETTINGS.lowStock) });
  const [f, setF] = useState(fromSettings);
  const [dom, setDom] = useState('');
  const [loc, setLoc] = useState('');
  const dirty = JSON.stringify(f) !== JSON.stringify(fromSettings());

  const addDom = () => {
    const d = dom.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return toast('Domínio inválido. Ex.: pm.pr.gov.br', 'err');
    if (!f.emailDomains.includes(d)) setF({ ...f, emailDomains: [...f.emailDomains, d] });
    setDom('');
  };
  const addLoc = () => {
    const l = loc.trim();
    if (!l) return;
    if (!f.locais.some((x) => norm(x) === norm(l))) setF({ ...f, locais: [...f.locais, l] });
    setLoc('');
  };
  const save = () => run(() => api.settings.save({ ...f, lowStock: f.lowStock === '' ? NaN : Number(f.lowStock) }, user), 'Configurações salvas');

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-[32px] leading-none font-bold text-graphite-900 flex items-center gap-2"><I.Settings size={26} className="text-navy-700" />Configurações</h2>
        <p className="text-sm text-slate-500 mt-1">Ajustes estruturais do aplicativo · exclusivo do <RoleBadge perfil="nivel_1" /></p>
      </div>

      <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-4">
        <h3 className="font-bold text-graphite-900 flex items-center gap-2"><I.Shield size={18} className="text-navy-600" />Identidade do aplicativo</h3>
        <Field label="Título do app" icon={I.Text}><input className={inputCls} value={f.appTitle} onChange={(e) => setF({ ...f, appTitle: e.target.value })} /></Field>
        <Field label="Nome do bloco (subtítulo)" icon={I.Pin}><input className={inputCls} value={f.appSubtitle} onChange={(e) => setF({ ...f, appSubtitle: e.target.value })} /></Field>
        <Field label="URL do brasão" icon={I.Image} hint="Caminho público da imagem (ex.: /logo-esfo.png). Se não carregar, o escudo padrão é exibido.">
          <input className={inputCls} value={f.logoUrl} onChange={(e) => setF({ ...f, logoUrl: e.target.value })} />
        </Field>
        <div className="flex items-center gap-3 rounded-lg hdr px-3 py-2.5 text-white" style={{ borderBottomWidth: 3 }}>
          <Logo height={44} src={f.logoUrl} />
          <div className="leading-tight min-w-0">
            <p className="font-display text-[24px] font-bold truncate">{f.appTitle || 'Título'}</p>
            <p className="text-[13px] text-gold-300 truncate">{f.appSubtitle || 'Subtítulo'}</p>
          </div>
          <span className="ml-auto text-[11px] text-navy-200">Prévia</span>
        </div>
      </section>

      <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-3">
        <h3 className="font-bold text-graphite-900 flex items-center gap-2"><I.Mail size={18} className="text-navy-600" />Domínios de e-mail permitidos</h3>
        <p className="text-sm text-slate-500">Cadastro e login só aceitam e-mails destes domínios.</p>
        <ChipList items={f.emailDomains} prefix="@" onRemove={(d) => setF({ ...f, emailDomains: f.emailDomains.filter((x) => x !== d) })} />
        <div className="flex gap-2">
          <input className={cx(inputCls, 'flex-1')} value={dom} onChange={(e) => setDom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDom())} placeholder="pm.pr.gov.br" />
          <Btn variant="secondary" onClick={addDom}><I.Plus size={18} />Adicionar</Btn>
        </div>
      </section>

      <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-3">
        <h3 className="font-bold text-graphite-900 flex items-center gap-2"><I.Pin size={18} className="text-navy-600" />Locais padrão</h3>
        <p className="text-sm text-slate-500">Atalhos exibidos ao abrir um novo chamado.</p>
        <ChipList items={f.locais} onRemove={(l) => setF({ ...f, locais: f.locais.filter((x) => x !== l) })} />
        <div className="flex gap-2">
          <input className={cx(inputCls, 'flex-1')} value={loc} onChange={(e) => setLoc(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLoc())} placeholder="Ex.: Banheiro 4º andar" />
          <Btn variant="secondary" onClick={addLoc}><I.Plus size={18} />Adicionar</Btn>
        </div>
      </section>

      <section className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-3">
        <h3 className="font-bold text-graphite-900 flex items-center gap-2"><I.Bell size={18} className="text-navy-600" />Alerta de estoque baixo</h3>
        <Field label="Alertar quando a quantidade for menor ou igual a" icon={I.Hash}>
          <input type="number" inputMode="numeric" min="0" className={cx(inputCls, 'max-w-[140px]')} value={f.lowStock} onChange={(e) => setF({ ...f, lowStock: e.target.value.replace(/\D/g, '') })} />
        </Field>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Btn variant="gold" disabled={!dirty} onClick={save}><I.Save size={18} />Salvar configurações</Btn>
        <Btn variant="secondary" onClick={async () => {
          if (await confirm({ title: 'Restaurar configurações padrão?', message: 'Título, brasão, domínios, locais e limite de estoque voltam aos valores originais.', confirmLabel: 'Restaurar', danger: true, icon: I.Reset })) {
            const ok = await run(() => api.settings.reset(user), 'Configurações restauradas');
            if (ok) setF(fromSettings());
          }
        }}><I.Reset size={18} />Restaurar padrão</Btn>
      </div>

    </div>
  );
}

