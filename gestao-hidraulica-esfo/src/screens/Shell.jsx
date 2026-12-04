import { useState, useEffect } from 'react';
import { Logo } from '../ui';
import { useApp } from '../context';
import { HomeButton, I, IconCadetes, IconChamados, IconConfig, IconEstoque, IconNovo, IconPerfil, NAV_ACTIVE, NAV_INACTIVE } from '../icons';
import { cx } from '../lib/utils';
import { ROLES, SETTINGS, can } from '../lib/config';
import { ConfigScreen } from './Config';
import { TicketDetail } from './TicketDetail';
import { ProfileScreen } from './Profile';
import { TicketsScreen } from './Tickets';
import { CadetsScreen } from './Cadets';
import { NewTicketScreen } from './NewTicket';
import { StockScreen } from './Stock';
import { ReportScreen } from './Report';

export function Shell() {
  const { user, data } = useApp();
  const isAdmin = can.viewUsers(user);   // Níveis 1 e 2
  const isMaster = can.settings(user);   // Nível 1
  const [tab, setTab] = useState('chamados');
  const [openId, setOpenId] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const goHome = () => { setOpenId(null); setReportOpen(false); setTab('chamados'); window.scrollTo(0, 0); };
  useEffect(() => {
    if (!isMaster && tab === 'config') setTab('chamados');
    if (!isAdmin) { if (tab === 'cadetes') setTab('chamados'); setReportOpen(false); }
  }, [isAdmin, isMaster]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  const pendUsers = data.users.filter((u) => u.status === 'pendente').length;
  const lowStock = data.materials.filter((m) => m.qtd <= SETTINGS.lowStock).length;
  const nav = [
    { k: 'chamados', l: 'Chamados', Icon: IconChamados },
    { k: 'estoque', l: 'Estoque', Icon: IconEstoque, badge: isAdmin ? lowStock : 0 },
    { k: 'novo', l: 'Novo', Icon: IconNovo, center: true },
    ...(isAdmin ? [{ k: 'cadetes', l: 'Cadetes', Icon: IconCadetes, badge: pendUsers }] : []),
    ...(isMaster ? [{ k: 'config', l: 'Config.', Icon: IconConfig }] : []),
    { k: 'perfil', l: 'Perfil', Icon: IconPerfil },
  ];

  return (
    <div className="app-shell min-h-screen pb-28">
      <header className="hdr text-white">
        <div className="max-w-2xl mx-auto px-4 pt-4 pb-4 flex items-center gap-3.5">
          <button onClick={goHome} className="shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400" aria-label="Início"><Logo height={48} /></button>
          <div className="flex-1 leading-tight">
            <p className="font-display text-[30px] leading-none font-bold tracking-tight truncate">{SETTINGS.appTitle}</p>
            <p className="text-[14px] text-gold-300 font-medium truncate mt-1">{SETTINGS.appSubtitle}</p>
            <p className="text-[13px] text-navy-200 truncate">{user.nomeGuerra} · {ROLES[user.perfil].label}</p>
          </div>
          {tab !== 'chamados' && <HomeButton onClick={goHome} />}
        </div>
        <div className="max-w-2xl mx-auto px-4 pb-3 -mt-1 flex justify-end gap-2">
          {isAdmin && (
            <button onClick={() => setReportOpen(true)} className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 text-navy-900 px-3 min-h-[34px] text-xs font-bold hover:bg-gold-300">
              <I.FileChart size={14} />Relatórios
            </button>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-5">
        {tab === 'chamados' && <TicketsScreen onOpen={setOpenId} onNew={() => setTab('novo')} />}
        {tab === 'novo' && <NewTicketScreen onCreated={(id) => { setTab('chamados'); setOpenId(id); }} />}
        {tab === 'estoque' && <StockScreen />}
        {tab === 'cadetes' && isAdmin && <CadetsScreen />}
        {tab === 'config' && isMaster && <ConfigScreen />}
        {tab === 'perfil' && <ProfileScreen onReport={() => setReportOpen(true)} />}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-20 pb-safe border-t-2 border-gold-400" style={{ background: 'linear-gradient(180deg,#111d44 0%,#0a1230 100%)' }} aria-label="Navegação principal">
        <div className="max-w-2xl mx-auto flex">
          {nav.map(({ k, l, Icon, badge, center }) => {
            const on = tab === k;
            return (
              <button key={k} onClick={() => setTab(k)} aria-current={on ? 'page' : undefined}
                className={cx('flex-1 flex flex-col items-center justify-end gap-1 pt-2 pb-1.5 min-h-[64px] relative focus:outline-none focus-visible:bg-white/10', nav.length > 5 ? 'text-[11px]' : 'text-[12.5px]')}
                style={{ color: center ? (on ? NAV_ACTIVE : '#E6EAF2') : (on ? NAV_ACTIVE : NAV_INACTIVE), fontWeight: on ? 700 : 500 }}>
                {center ? (
                  <span className={cx('-mt-7 rounded-full p-1 transition-transform', on ? 'scale-105' : '')}
                    style={{ background: '#0a1230', boxShadow: on ? '0 0 0 2px #F5C400, 0 6px 16px rgba(245,196,0,.35)' : '0 6px 14px rgba(0,0,0,.45)' }}>
                    <Icon active={on} size={46} />
                  </span>
                ) : <Icon active={on} size={26} />}
                <span>{l}</span>
                {badge > 0 && <span className="absolute top-1 left-1/2 ml-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold grid place-items-center ring-2 ring-navy-900">{badge}</span>}
                {on && !center && <span className="absolute top-0 h-[3px] w-10 rounded-b" style={{ background: NAV_ACTIVE }} />}
              </button>
            );
          })}
        </div>
      </nav>

      {openId && <TicketDetail id={openId} onClose={() => setOpenId(null)} onHome={goHome} />}
      {reportOpen && isAdmin && <ReportScreen onClose={() => setReportOpen(false)} onHome={goHome} />}
    </div>
  );
}

