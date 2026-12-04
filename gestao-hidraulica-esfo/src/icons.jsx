import React from 'react';
import { cx } from './lib/utils';

const svgEl = (tag, attrs) => ({ tag, attrs });
const C = (cx, cy, r) => svgEl('circle', { cx, cy, r });
const R = (x, y, width, height, rx = 2) => svgEl('rect', { x, y, width, height, rx });
const mk = (...els) => function Icon({ size = 18, className = '', strokeWidth = 2, ...p }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={'shrink-0 ' + className} {...p}>
      {els.map((e, i) => typeof e === 'string' ? <path key={i} d={e} /> : React.createElement(e.tag, { key: i, ...e.attrs }))}
    </svg>
  );
};
const DOC = 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z';
const DOC_FOLD = 'M14 2v4a2 2 0 0 0 2 2h4';
const BOX = ['m7.5 4.27 9 5.15', 'M3.29 7 12 12l8.71-5', 'M12 22V12'];
const BOX_OPEN = 'M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14';
const PERSON = ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', C(9, 7, 4)];
const SHIELD = 'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z';
const ROTATE = ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5'];

export const I = {
  // navegação
  Back: mk('m12 19-7-7 7-7', 'M19 12H5'),
  Chevron: mk('m9 18 6-6-6-6'),
  X: mk('M18 6 6 18', 'm6 6 12 12'),
  Search: mk(C(11, 11, 8), 'm21 21-4.3-4.3'),
  Repeat: mk('m17 2 4 4-4 4', 'M3 11v-1a4 4 0 0 1 4-4h14', 'm7 22-4-4 4-4', 'M21 13v1a4 4 0 0 1-4 4H3'),
  LogOut: mk('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'),
  LogIn: mk('M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4', 'm10 17 5-5-5-5', 'M15 12H3'),
  // pessoas
  User: mk('M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', C(12, 7, 4)),
  Users: mk(...PERSON, 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'),
  UserPlus: mk(...PERSON, 'M19 8v6', 'M22 11h-6'),
  UserCheck: mk(...PERSON, 'm16 11 2 2 4-4'),
  UserMinus: mk(...PERSON, 'M22 11h-6'),
  UserX: mk(...PERSON, 'm17 8 5 5', 'm22 8-5 5'),
  Shield: mk(SHIELD, 'm9 12 2 2 4-4'),
  ShieldUp: mk(SHIELD, 'm9 13 3-3 3 3', 'M12 10v6'),
  ShieldDown: mk(SHIELD, 'm9 12 3 3 3-3', 'M12 15V9'),
  // status e alertas
  Check: mk('M20 6 9 17l-5-5'),
  CheckCircle: mk(C(12, 12, 10), 'm9 12 2 2 4-4'),
  Clock: mk(C(12, 12, 10), 'M12 6v6l4 2'),
  Circle: mk(C(12, 12, 10), 'M12 8v4', 'M12 16h.01'),
  Alert: mk('m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3', 'M12 9v4', 'M12 17h.01'),
  Bell: mk('M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'),
  // chamados
  List: mk(R(8, 2, 8, 4, 1), 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2', 'M12 11h4', 'M12 16h4', 'M8 11h.01', 'M8 16h.01'),
  Pin: mk('M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z', C(12, 10, 3)),
  Camera: mk('M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z', C(12, 13, 3)),
  Image: mk(R(3, 3, 18, 18), C(9, 9, 2), 'm21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21'),
  Wrench: mk('M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'),
  Note: mk('M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'),
  Text: mk('M17 6.1H3', 'M21 12.1H3', 'M15.1 18H3'),
  History: mk(...ROTATE, 'M12 7v5l4 2'),
  Reset: mk(...ROTATE),
  // estoque
  Package: mk('M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z', ...BOX),
  PackagePlus: mk('M16 16h6', 'M19 13v6', BOX_OPEN, ...BOX),
  PackageMinus: mk('M16 16h6', BOX_OPEN, ...BOX),
  Hash: mk('M4 9h16', 'M4 15h16', 'M10 3 8 21', 'M16 3l-2 18'),
  Tag: mk('M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z', C(7.5, 7.5, 0.5)),
  Plus: mk('M5 12h14', 'M12 5v14'),
  Minus: mk('M5 12h14'),
  Up: mk('m5 12 7-7 7 7', 'M12 19V5'),
  Down: mk('M12 5v14', 'm19 12-7 7-7-7'),
  // relatórios e documentos
  FileText: mk(DOC, DOC_FOLD, 'M10 9H8', 'M16 13H8', 'M16 17H8'),
  FileChart: mk(DOC, DOC_FOLD, 'M8 18v-2', 'M12 18v-5', 'M16 18v-7'),
  Calendar: mk(R(3, 4, 18, 18), 'M16 2v4', 'M8 2v4', 'M3 10h18', 'M8 14h.01', 'M12 14h.01', 'M16 14h.01', 'M8 18h.01', 'M12 18h.01'),
  Printer: mk('M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6', R(6, 14, 12, 8, 1)),
  Copy: mk(R(8, 8, 14, 14), 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'),
  // edição
  Pencil: mk('M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z', 'm15 5 4 4'),
  Trash: mk('M3 6h18', 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6', 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2', 'M10 11v6', 'M14 11v6'),
  Settings: mk('M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z', C(12, 12, 3)),
  Save: mk('M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7', 'M7 3v4a1 1 0 0 0 1 1h7'),
  // acesso
  Mail: mk(R(2, 4, 20, 16), 'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7'),
  Lock: mk(R(3, 11, 18, 11), 'M7 11V7a5 5 0 0 1 10 0v4'),
  Eye: mk('M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z', C(12, 12, 3)),
  EyeOff: mk('M9.88 9.88a3 3 0 1 0 4.24 4.24', 'M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68', 'M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61', 'm2 2 20 20'),
};
I.Hand = I.UserCheck; // compatibilidade

/* =====================================================================
   2b. ÍCONES PERSONALIZADOS DA NAVEGAÇÃO (SVG próprio, traço 2, cantos arredondados)
   Cor via currentColor: dourado quando ativo, cinza-claro quando inativo.
   ===================================================================== */
export const NAV_ACTIVE = '#F5C400';
export const NAV_INACTIVE = '#AEB6C8';
export const NAV_NAVY = '#0A1230';

const NavSvg = ({ size = 26, children, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{children}</svg>
);

/** Chamados: prancheta de ordem de serviço com gota d'água */
export function IconChamados({ active, size }) {
  return (
    <NavSvg size={size}>
      <path d="M9 4H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="2.5" width="6" height="3.5" rx="1" fill={active ? 'currentColor' : 'none'} />
      <path d="M8.5 10.5h4" />
      <path d="M8.5 14h2.5" />
      <path d="M15.5 11.5s-2.5 2.8-2.5 4.6a2.5 2.5 0 0 0 5 0c0-1.8-2.5-4.6-2.5-4.6z" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.3 : 0} />
    </NavSvg>
  );
}

/** Estoque: caixa de ferramentas com alça e trava */
export function IconEstoque({ active, size }) {
  return (
    <NavSvg size={size}>
      <path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8" />
      <rect x="3" y="8" width="18" height="12" rx="2" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.18 : 0} />
      <path d="M3 13h7.5M13.5 13H21" />
      <rect x="10.5" y="11.5" width="3" height="3.5" rx="0.8" fill={active ? 'currentColor' : 'none'} />
    </NavSvg>
  );
}

/** Novo: círculo dourado preenchido com "+" em azul-marinho (ação de destaque) */
export function IconNovo({ active, size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill={NAV_ACTIVE} />
      {active && <circle cx="12" cy="12" r="11" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" />}
      <path d="M12 7.5v9M7.5 12h9" stroke={NAV_NAVY} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Perfil: silhueta do cadete com estrela no peito */
export function IconPerfil({ active, size }) {
  return (
    <NavSvg size={size}>
      <circle cx="12" cy="7.5" r="3.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.3 : 0} />
      <path d="M4.5 21c0-4.2 3.4-7 7.5-7s7.5 2.8 7.5 7" />
      <path d="M12 15.3l.53 1.37 1.47.08-1.14.93.37 1.42L12 18.3l-1.23.8.37-1.42-1.14-.93 1.47-.08z" fill="currentColor" strokeWidth="1" />
    </NavSvg>
  );
}

/** Início: casa clássica com porta (voltar ao menu inicial) */
export function IconHome({ active, size }) {
  return (
    <NavSvg size={size}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.18 : 0} />
      <path d="M10 21v-5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.35 : 0} />
    </NavSvg>
  );
}

/** Botão padronizado "Início": branco/cinza-claro em repouso, dourado ao tocar, focar ou quando ativo. */
export function HomeButton({ onClick, active, className = '' }) {
  return (
    <button type="button" onClick={onClick} title="Início" aria-label="Voltar ao início"
      className={cx('shrink-0 flex flex-col items-center justify-center gap-0.5 min-w-[50px] h-12 px-1.5 rounded-lg text-[11px] font-semibold transition-colors',
        'hover:bg-white/10 hover:text-gold-400 active:text-gold-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:text-gold-400',
        active ? 'text-gold-400' : 'text-[#E6EAF2]', className)}>
      <IconHome active={active} size={22} />
      <span className="leading-none">Início</span>
    </button>
  );
}

/** Configurações (só Nível 1): engrenagem */
export function IconConfig({ active, size }) {
  return <I.Settings size={size} strokeWidth={2} style={active ? { fill: 'currentColor', fillOpacity: 0.18 } : undefined} />;
}

/** Cadetes (Níveis 1 e 2): dois cadetes, no mesmo estilo */
export function IconCadetes({ active, size }) {
  return (
    <NavSvg size={size}>
      <circle cx="9" cy="8" r="3" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.3 : 0} />
      <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
      <path d="M16 5.3a3 3 0 0 1 0 5.4" />
      <path d="M18 14.8c1.8.7 3 2.4 3 5.2" />
    </NavSvg>
  );
}

