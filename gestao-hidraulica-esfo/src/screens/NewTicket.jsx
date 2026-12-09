import { useState } from 'react';
import { Btn, Field, PhotoPicker, Toggle, inputCls } from '../ui';
import { useApp } from '../context';
import { I } from '../icons';
import { cx } from '../lib/utils';
import { api } from '../lib/api';

const OUTRO = '__outro__';
const chave = (s) => String(s || '').trim().toLowerCase();

/* ---------- Novo chamado ---------- */
export function NewTicketScreen({ onCreated }) {
  const { run, user, data } = useApp();
  const [f, setF] = useState({ descricao: '', local: '', especializada: false });
  const [escolha, setEscolha] = useState('');
  const [fotos, setFotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const locais = data.locais || [];

  // Mesmo critério do banco: nome igual, sem diferenciar maiúsculas/minúsculas
  const localPadrao = locais.find((l) => chave(l.nome) === chave(f.local));
  const respArea = localPadrao && localPadrao.responsavelId
    ? data.users.find((u) => u.id === localPadrao.responsavelId && u.status === 'ativo' && u.perfil === 'nivel_3')
    : null;
  const statusPrevisto = f.especializada ? 'Roxo (necessita de especializada)' : respArea ? 'Amarelo (reparo pendente)' : 'Vermelho (sem atribuição)';

  const escolher = (v) => {
    setEscolha(v);
    if (v === OUTRO) setF({ ...f, local: '' });
    else setF({ ...f, local: (locais.find((l) => l.id === v) || {}).nome || '' });
  };

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    const msg = respArea && !f.especializada
      ? `Chamado aberto — atribuído a ${respArea.nomeGuerra} (Amarelo)`
      : f.especializada ? 'Chamado aberto — status Roxo (especializada)' : 'Chamado aberto — status Vermelho';
    const c = await run(() => api.tickets.create({ ...f, fotos }, user), msg);
    setBusy(false);
    if (c) { setF({ descricao: '', local: '', especializada: false }); setEscolha(''); setFotos([]); onCreated(c.id); }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <h2 className="font-display text-[32px] leading-none font-bold text-graphite-900 flex items-center gap-2"><I.List size={26} className="text-navy-700" />Novo chamado</h2>
        <p className="text-sm text-slate-500">Registre o problema hidráulico encontrado.</p>
      </div>
      <div className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-4">
        <Field label="Local" icon={I.Pin}>
          <select className={inputCls} value={escolha} onChange={(e) => escolher(e.target.value)} required>
            <option value="" disabled>Selecione o local…</option>
            {locais.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
            <option value={OUTRO}>Outro local (digitar)</option>
          </select>
        </Field>
        {escolha === OUTRO && (
          <Field label="Descreva o local" icon={I.Pin} hint="Locais fora da lista padrão entram sem responsável (Vermelho).">
            <input className={inputCls} value={f.local} onChange={(e) => setF({ ...f, local: e.target.value })} placeholder="Ex.: Corredor do 4º andar — bebedouro" required autoFocus />
          </Field>
        )}

        {f.local.trim() && (
          <div className={cx('flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm ring-1',
            respArea ? 'bg-amber-50 text-amber-900 ring-amber-200' : 'bg-slate-50 text-slate-700 ring-slate-200')}>
            {respArea ? <I.UserCheck size={18} className="mt-0.5 text-amber-600" /> : <I.Circle size={18} className="mt-0.5 text-red-600" />}
            <span>
              {respArea
                ? <>Responsável automático pela área: <b>{respArea.nomeGuerra}</b>.</>
                : localPadrao ? <>Este local ainda não tem cadete responsável.</> : <>Local fora da lista padrão.</>}
              {' '}Entrará com status <b>{statusPrevisto}</b>
              {respArea && f.especializada ? `, com ${respArea.nomeGuerra} registrado como responsável de referência` : ''}.
            </span>
          </div>
        )}

        <Field label="Descrição do problema" icon={I.Note}>
          <textarea className={cx(inputCls, 'min-h-[110px]')} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} placeholder="O que está acontecendo? Desde quando? Há risco de alagamento?" required />
        </Field>
        <PhotoPicker photos={fotos} setPhotos={setFotos} label="Fotos do problema" />
        <Toggle checked={f.especializada} onChange={(v) => setF({ ...f, especializada: v })} label="Necessita de especializada" desc="Marque se o reparo foge da alçada interna (elétrica, alvenaria, tubulação embutida)." />
      </div>
      <Btn type="submit" variant="gold" className="w-full" disabled={busy || !f.local.trim()}><I.Plus size={18} />Abrir chamado</Btn>
    </form>
  );
}
