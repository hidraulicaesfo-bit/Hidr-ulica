import { useState, useEffect, useCallback } from 'react';
import { Btn, Sheet } from './ui';
import { AppCtx } from './context';
import { I } from './icons';
import { supabase } from './lib/supabase';
import { cx, uid } from './lib/utils';
import { api } from './lib/api';
import { Shell } from './screens/Shell';
import { LoginScreen, NewPasswordSheet, PendingScreen } from './screens/Login';

/* =====================================================================
   APP RAIZ — sessão, dados compartilhados (Supabase), tempo real,
   avisos (toasts) e diálogos de confirmação.
   ===================================================================== */
const VAZIO = { users: [], tickets: [], materials: [], moves: [], locais: [] };

export default function App() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [data, setData] = useState(VAZIO);
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [recuperando, setRecuperando] = useState(false);

  const toast = useCallback((msg, tone = 'ok') => {
    const id = uid();
    setToasts((t) => [...t, { id, msg, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'err' ? 5000 : 3000);
  }, []);

  const refresh = useCallback(async () => {
    await api.settings.load();
    const me = await api.auth.currentUser();
    if (!me || me.status !== 'ativo') { setUser(me); setData(VAZIO); return; }
    const [users, tickets, materials, moves, locais] = await Promise.all([api.users.list(), api.tickets.list(), api.stock.list(), api.stock.moves(), api.locais.list()]);
    setData({ users, tickets, materials, moves, locais }); setUser(me);
  }, []);

  // sessão inicial + mudanças de login/logout/recuperação de senha
  useEffect(() => {
    refresh().catch((e) => toast(e.message, 'err')).finally(() => setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setRecuperando(true);
      if (['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(event)) setTimeout(() => refresh().catch(() => {}), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [refresh, toast]);

  // tempo real: qualquer alteração feita por outro cadete atualiza esta tela
  const ativo = user && user.status === 'ativo';
  useEffect(() => {
    if (!ativo) return undefined;
    let t;
    const atualizar = () => { clearTimeout(t); t = setTimeout(() => refresh().catch(() => {}), 500); };
    const canal = supabase.channel('mudancas-bloco');
    ['chamados', 'chamado_historico', 'materiais', 'movimentos', 'profiles', 'app_settings', 'locais_padrao']
      .forEach((table) => canal.on('postgres_changes', { event: '*', schema: 'public', table }, atualizar));
    canal.subscribe();
    const aoVoltar = () => { if (document.visibilityState === 'visible') atualizar(); };
    document.addEventListener('visibilitychange', aoVoltar);
    const relogio = setInterval(atualizar, 45 * 60 * 1000); // renova links das fotos antes de expirarem
    return () => { clearTimeout(t); clearInterval(relogio); supabase.removeChannel(canal); document.removeEventListener('visibilitychange', aoVoltar); };
  }, [ativo, refresh]);

  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve: (v) => { setDialog(null); resolve(v); } })), []);
  const run = useCallback(async (fn, okMsg) => {
    try { const r = await fn(); await refresh(); if (okMsg) toast(okMsg); return r === undefined ? true : r; }
    catch (e) { toast((e && e.message) || 'Erro inesperado', 'err'); refresh().catch(() => {}); return false; }
  }, [refresh, toast]);
  const userName = useCallback((id) => { const u = data.users.find((x) => x.id === id); return u ? u.nomeGuerra : 'Usuário removido'; }, [data.users]);

  if (!ready) return <div className="boot">Carregando…</div>;

  return (
    <AppCtx.Provider value={{ user, data, run, toast, confirm, refresh, userName }}>
      {!user ? <LoginScreen /> : user.status !== 'ativo' ? <PendingScreen /> : <Shell />}

      {recuperando && user && <NewPasswordSheet onClose={() => setRecuperando(false)} />}

      <div className="no-print fixed top-3 inset-x-0 z-[60] flex flex-col items-center gap-2 px-4 pointer-events-none" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx('sheet-in pointer-events-auto max-w-sm w-full rounded-xl px-4 py-3 text-sm font-semibold shadow-lg flex items-start gap-2',
            t.tone === 'err' ? 'bg-red-600 text-white' : 'bg-graphite-900 text-white')}>
            {t.tone === 'err' ? <I.Alert size={18} className="shrink-0 mt-px" /> : <I.Check size={18} className="shrink-0 mt-px" />}<span>{t.msg}</span>
          </div>
        ))}
      </div>

      {dialog && (
        <Sheet title={dialog.title} onClose={() => dialog.resolve(false)} footer={<>
          <Btn variant="secondary" className="flex-1" onClick={() => dialog.resolve(false)}><I.X size={18} />Cancelar</Btn>
          <Btn variant={dialog.danger ? 'danger' : 'primary'} className="flex-1" onClick={() => dialog.resolve(true)}>{(() => { const DI = dialog.icon || (dialog.danger ? I.Trash : I.Check); return <DI size={18} />; })()}{dialog.confirmLabel || 'Confirmar'}</Btn>
        </>}>
          <p className="text-graphite-700 flex items-start gap-2.5"><span className={cx('w-9 h-9 rounded-lg grid place-items-center shrink-0', dialog.danger ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600')}>{dialog.danger ? <I.Alert size={18} /> : <I.CheckCircle size={18} />}</span><span className="pt-1.5">{dialog.message}</span></p>
        </Sheet>
      )}
    </AppCtx.Provider>
  );
}
