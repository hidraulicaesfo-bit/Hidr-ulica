import { useState, useEffect, useRef } from 'react';
import { useApp } from './context';
import { I } from './icons';
import { STATUS, statusOf } from './lib/status';
import { compressImage, cx } from './lib/utils';
import { CONFIG, ROLES, SETTINGS } from './lib/config';

export function Btn({ variant = 'primary', size = 'md', className = '', children, ...p }) {
  const v = {
    primary: 'bg-navy-800 text-white hover:bg-navy-700 active:bg-navy-900',
    gold: 'bg-gold-400 text-navy-900 hover:bg-gold-300 active:bg-gold-500 shadow-sm',
    secondary: 'bg-white text-navy-800 ring-1 ring-slate-300 hover:bg-slate-50',
    ghost: 'text-navy-700 hover:bg-navy-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700',
    warn: 'bg-amber-400 text-amber-950 hover:bg-amber-300',
    purple: 'bg-purple-600 text-white hover:bg-purple-700',
  }[variant];
  const s = size === 'sm' ? 'min-h-[38px] px-3 text-sm' : 'min-h-[46px] px-4 text-[15px]';
  return <button className={cx('inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-1', v, s, className)} {...p}>{children}</button>;
}

export function Field({ label, hint, icon: Ico, children }) {
  return (
    <label className="block">
      <span className="flex items-center gap-1.5 text-sm font-semibold text-graphite-800 mb-1.5">{Ico && <Ico size={16} className="text-navy-600" />}{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}
    </label>
  );
}
export const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-graphite-900 placeholder:text-slate-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-200';

export function Toggle({ checked, onChange, label, desc, disabled }) {
  return (
    <button type="button" disabled={disabled} onClick={() => onChange(!checked)}
      className={cx('w-full flex items-center gap-3 rounded-xl p-3.5 text-left ring-1 transition disabled:opacity-60',
        checked ? 'bg-purple-50 ring-purple-300' : 'bg-white ring-slate-200')}>
      <span className={cx('grid place-items-center w-9 h-9 rounded-lg shrink-0', checked ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-500')}><I.Alert size={18} /></span>
      <span className="flex-1">
        <span className="block font-semibold text-graphite-900">{label}</span>
        {desc && <span className="block text-xs text-slate-500">{desc}</span>}
      </span>
      <span className={cx('relative w-11 h-6 rounded-full transition shrink-0', checked ? 'bg-purple-600' : 'bg-slate-300')}>
        <span className={cx('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </span>
    </button>
  );
}

export function Emblem({ size = 44 }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 40 46" aria-hidden="true" className="shrink-0 drop-shadow">
      <path d="M20 2 L36 8 V22 C36 33 29 40 20 44 C11 40 4 33 4 22 V8 Z" fill="#f5c400" />
      <path d="M20 5.5 L33 10.4 V22 C33 31 27.4 36.8 20 40.4 C12.6 36.8 7 31 7 22 V10.4 Z" fill="#1d2f8a" />
      <path d="M20 13 C20 13 13.5 20.5 13.5 25 A6.5 6.5 0 0 0 26.5 25 C26.5 20.5 20 13 20 13 Z" fill="#f5c400" />
      <path d="M17 25.5 A3 3 0 0 0 20 28.5" stroke="#1d2f8a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Brasão institucional com fallback para o escudo desenhado. */
export function Logo({ height = 48, src }) {
  const url = src === undefined ? SETTINGS.logoUrl : src;
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [url]);
  if (failed || !url) return <Emblem size={Math.round(height / 1.15)} />;
  return (
    <img src={url} alt="Brasão da Escola de Formação de Oficiais — PMPR" onError={() => setFailed(true)}
      style={{ height, width: 'auto' }} className="object-contain shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,.45)]" />
  );
}

export function Notice({ children, tone = 'gold', onClick, active }) {
  const bar = { gold: 'border-l-gold-700', purple: 'border-l-purple-600', orange: 'border-l-orange-500', amber: 'border-l-gold-500' }[tone];
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={cx('w-full text-left flex items-start gap-2.5 rounded-xl bg-[#f3f6fc] ring-1 ring-slate-200 border-l-[6px] px-4 py-3.5 text-[15px] text-graphite-900', bar, active && 'ring-2 ring-gold-400')}>
      {children}
    </Tag>
  );
}

export const StatusChip = ({ c, soft }) => {
  const s = STATUS[statusOf(c)];
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold', soft ? 'ring-1 ' + s.soft : s.chip)}><s.Icon size={13} />{s.label}</span>;
};
/** Selo de nível de acesso. */
export const RoleBadge = ({ perfil }) => {
  const r = ROLES[perfil] || ROLES.nivel_3;
  const Ico = r.n === 1 ? I.Shield : r.n === 2 ? I.Users : I.Wrench;
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap align-middle', r.badge)}><Ico size={12} />{r.label}</span>;
};

/** Selo para chamados concluídos que passaram por equipe especializada. */
export const EspTag = () => (
  <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 text-purple-800 ring-1 ring-purple-500 px-2.5 py-1 text-xs font-bold"><I.Wrench size={13} />Via especializada</span>
);

export function Sheet({ title, onClose, children, footer }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 bg-black/40 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="sheet-in w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h3 className="font-bold text-lg text-navy-900">{title}</h3>
          <button onClick={onClose} className="w-10 h-10 grid place-items-center rounded-lg hover:bg-slate-100" aria-label="Fechar"><I.X size={20} /></button>
        </div>
        <div className="p-4 overflow-y-auto space-y-4">{children}</div>
        {footer && <div className="p-4 border-t border-slate-200 flex gap-2 pb-safe">{footer}</div>}
      </div>
    </div>
  );
}

export function PhotoPicker({ photos, setPhotos, label = 'Fotos' }) {
  const { toast } = useApp();
  const camRef = useRef(); const galRef = useRef();
  const [busy, setBusy] = useState(false);
  const onFiles = async (files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    const room = CONFIG.MAX_PHOTOS - photos.length;
    if (room <= 0) return toast(`Máximo de ${CONFIG.MAX_PHOTOS} fotos por envio.`, 'err');
    setBusy(true);
    try {
      const out = [];
      for (const f of list.slice(0, room)) out.push(await compressImage(f));
      setPhotos([...photos, ...out]);
      if (list.length > room) toast(`Apenas ${room} foto(s) adicionada(s) — limite atingido.`, 'err');
    } catch (e) { toast(e.message, 'err'); }
    setBusy(false);
  };
  return (
    <div>
      <span className="flex items-center gap-1.5 text-sm font-semibold text-graphite-800 mb-1.5"><I.Camera size={16} className="text-navy-600" />{label} <span className="font-normal text-slate-500">({photos.length}/{CONFIG.MAX_PHOTOS})</span></span>
      <div className="grid grid-cols-2 gap-2">
        <Btn type="button" variant="secondary" onClick={() => camRef.current.click()} disabled={busy}><I.Camera size={18} />Câmera</Btn>
        <Btn type="button" variant="secondary" onClick={() => galRef.current.click()} disabled={busy}><I.Image size={18} />Galeria</Btn>
      </div>
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
      <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
      {busy && <p className="text-xs text-slate-500 mt-2">Processando imagens…</p>}
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-3">
          {photos.map((p, i) => (
            <div key={i} className="relative aspect-square rounded-lg overflow-hidden ring-1 ring-slate-200 bg-slate-100">
              <img src={p} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
              <button type="button" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                className="absolute top-1 right-1 w-8 h-8 grid place-items-center rounded-full bg-black/60 text-white" aria-label="Remover foto"><I.X size={16} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Gallery({ photos, label, onOpen }) {
  if (!photos.length) return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
      <I.Image size={20} className="mx-auto mb-1 text-slate-400" />Sem fotos — {label.toLowerCase()}
    </div>
  );
  return (
    <div className="flex gap-2 overflow-x-auto noscroll snap-x snap-mandatory">
      {photos.map((p, i) => (
        <button key={i} onClick={() => onOpen(p)} className="snap-start shrink-0 w-28 h-28 rounded-lg overflow-hidden ring-1 ring-slate-200">
          <img src={p} alt={`${label} ${i + 1}`} className="w-full h-full object-cover" />
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon: Ico, title, text }) {
  return (
    <div className="text-center py-10 px-6 rounded-2xl border-2 border-dashed border-slate-300/80">
      <div className="w-12 h-12 rounded-xl bg-navy-50 text-navy-700 grid place-items-center mx-auto mb-3"><Ico size={24} /></div>
      <p className="text-[17px] text-slate-600">{title}</p>
      <p className="text-sm text-slate-500 mt-1">{text}</p>
    </div>
  );
}

