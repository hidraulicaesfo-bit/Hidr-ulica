import { useState } from 'react';
import { Btn, Field, PhotoPicker, Toggle, inputCls } from '../ui';
import { useApp } from '../context';
import { I } from '../icons';
import { cx } from '../lib/utils';
import { api } from '../lib/api';
import { SETTINGS } from '../lib/config';

/* ---------- Novo chamado ---------- */
export function NewTicketScreen({ onCreated }) {
  const { run, user } = useApp();
  const [f, setF] = useState({ descricao: '', local: '', especializada: false });
  const [fotos, setFotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const sugestoes = SETTINGS.locais;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    const c = await run(() => api.tickets.create({ ...f, fotos }, user), f.especializada ? 'Chamado aberto — status Roxo (especializada)' : 'Chamado aberto — status Vermelho');
    setBusy(false);
    if (c) { setF({ descricao: '', local: '', especializada: false }); setFotos([]); onCreated(c.id); }
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <h2 className="font-display text-[32px] leading-none font-bold text-graphite-900 flex items-center gap-2"><I.List size={26} className="text-navy-700" />Novo chamado</h2>
        <p className="text-sm text-slate-500">Registre o problema hidráulico encontrado.</p>
      </div>
      <div className="bg-white rounded-xl ring-1 ring-slate-200 p-4 space-y-4">
        <Field label="Local" icon={I.Pin}>
          <input className={inputCls} value={f.local} onChange={(e) => setF({ ...f, local: e.target.value })} placeholder="Ex.: Banheiro 2º andar — Box 3" required />
        </Field>
        <div className="flex flex-wrap gap-1.5 -mt-2">
          {sugestoes.map((s) => <button type="button" key={s} onClick={() => setF({ ...f, local: s })} className="text-xs px-2.5 py-1.5 rounded-full bg-slate-100 text-graphite-700 hover:bg-navy-50">{s}</button>)}
        </div>
        <Field label="Descrição do problema" icon={I.Note}>
          <textarea className={cx(inputCls, 'min-h-[110px]')} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} placeholder="O que está acontecendo? Desde quando? Há risco de alagamento?" required />
        </Field>
        <PhotoPicker photos={fotos} setPhotos={setFotos} label="Fotos do problema" />
        <Toggle checked={f.especializada} onChange={(v) => setF({ ...f, especializada: v })} label="Necessita de especializada" desc="Marque se o reparo foge da alçada interna (elétrica, alvenaria, tubulação embutida)." />
      </div>
      <Btn type="submit" variant="gold" className="w-full" disabled={busy}><I.Plus size={18} />Abrir chamado</Btn>
    </form>
  );
}

