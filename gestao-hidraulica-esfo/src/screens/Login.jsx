import { useState } from 'react';
import { Btn, Field, Logo, Sheet, inputCls } from '../ui';
import { useApp } from '../context';
import { I } from '../icons';
import { cx, emailDomainOk } from '../lib/utils';
import { api } from '../lib/api';
import { SETTINGS } from '../lib/config';

/* ---------- Login / Cadastro / Recuperação de senha ---------- */
export function LoginScreen() {
  const { run, toast } = useApp();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ email: '', senha: '', nomeGuerra: '', nomeCompleto: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [esqueci, setEsqueci] = useState(false);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const domainBad = f.email.includes('@') && !emailDomainOk(f.email);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setAviso(null);
    if (mode === 'login') await run(() => api.auth.login(f.email, f.senha));
    else {
      const r = await run(() => api.auth.register(f));
      if (r && r.precisaConfirmar) {
        setAviso('Cadastro enviado! Abra o link de confirmação que chegou no seu e-mail. Depois, aguarde a aprovação de um Gerente (Nível 2) ou Admin (Nível 1).');
        setMode('login'); setF({ ...f, senha: '' });
      }
    }
    setBusy(false);
  };

  const enviarRecuperacao = async () => {
    if (!emailDomainOk(f.email)) return toast('Digite seu e-mail institucional no campo de e-mail.', 'err');
    const ok = await run(() => api.auth.resetPassword(f.email));
    if (ok) { setEsqueci(false); setAviso('Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.'); }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="hdr text-white px-6 pt-10 pb-8">
        <div className="max-w-sm mx-auto flex items-center gap-4">
          <Logo height={72} />
          <div>
            <h1 className="font-display text-[40px] leading-none font-bold tracking-tight">{SETTINGS.appTitle}</h1>
            <p className="text-gold-300 mt-1.5 text-[17px] font-medium">{SETTINGS.appSubtitle}</p>
          </div>
        </div>
      </div>
      <div className="flex-1 px-4 pt-6 pb-10">
        <div className="max-w-sm mx-auto bg-white rounded-2xl shadow-lg ring-1 ring-slate-200 border-t-4 border-gold-400 p-5">
          <div className="grid grid-cols-2 bg-slate-100 rounded-lg p-1 mb-5">
            {[['login', 'Entrar', I.LogIn], ['register', 'Cadastrar', I.UserPlus]].map(([k, l, Ico]) => (
              <button key={k} onClick={() => { setMode(k); setAviso(null); }} className={cx('min-h-[40px] rounded-md text-sm font-bold inline-flex items-center justify-center gap-1.5', mode === k ? 'bg-navy-800 shadow text-gold-300' : 'text-slate-500')}><Ico size={16} />{l}</button>
            ))}
          </div>
          {aviso && <div className="mb-4 rounded-lg bg-emerald-50 ring-1 ring-emerald-200 p-3 text-sm text-emerald-800 flex gap-2"><I.CheckCircle size={18} className="mt-0.5" /><span>{aviso}</span></div>}
          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && <>
              <Field label="Nome de guerra" icon={I.User}><input className={inputCls} value={f.nomeGuerra} onChange={up('nomeGuerra')} placeholder="Ex.: Cad. Souza" required /></Field>
              <Field label="Nome completo" icon={I.Text}><input className={inputCls} value={f.nomeCompleto} onChange={up('nomeCompleto')} required /></Field>
            </>}
            <Field label="E-mail institucional" hint={domainBad ? null : `Domínio aceito: @${SETTINGS.emailDomains.join(', @')}`}>
              <div className="relative">
                <I.Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className={cx(inputCls, 'pl-10', domainBad && 'border-red-400 ring-2 ring-red-100')} type="email" autoComplete="email" value={f.email} onChange={up('email')} placeholder={`nome@${SETTINGS.emailDomains[0] || 'pm.pr.gov.br'}`} required />
              </div>
              {domainBad && <span className="block text-xs text-red-600 mt-1">Use o e-mail institucional @{SETTINGS.emailDomains[0]}</span>}
            </Field>
            <Field label="Senha">
              <div className="relative">
                <I.Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className={cx(inputCls, 'pl-10 pr-12')} type={show ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.senha} onChange={up('senha')} required minLength={mode === 'register' ? 6 : undefined} />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 grid place-items-center text-slate-500" aria-label="Mostrar senha">{show ? <I.EyeOff size={18} /> : <I.Eye size={18} />}</button>
              </div>
            </Field>
            <Btn type="submit" variant="gold" className="w-full" disabled={busy || domainBad}>{mode === 'login' ? <><I.LogIn size={18} />Entrar</> : <><I.UserPlus size={18} />Solicitar cadastro</>}</Btn>
          </form>
          {mode === 'login' && (
            <button type="button" onClick={() => setEsqueci(true)} className="w-full mt-3 min-h-[40px] text-sm font-semibold text-navy-700 inline-flex items-center justify-center gap-1.5 hover:underline"><I.Lock size={15} />Esqueci minha senha</button>
          )}
        </div>
        <p className="max-w-sm mx-auto mt-4 text-center text-xs text-slate-500">Novos cadastros entram como Nível 3 e precisam ser aprovados por um Gerente ou Admin.</p>
      </div>

      {esqueci && (
        <Sheet title="Recuperar senha" onClose={() => setEsqueci(false)} footer={<>
          <Btn variant="secondary" className="flex-1" onClick={() => setEsqueci(false)}><I.X size={18} />Cancelar</Btn>
          <Btn variant="gold" className="flex-1" onClick={enviarRecuperacao}><I.Mail size={18} />Enviar link</Btn>
        </>}>
          <Field label="E-mail institucional" icon={I.Mail}>
            <input className={inputCls} type="email" value={f.email} onChange={up('email')} placeholder={`nome@${SETTINGS.emailDomains[0] || 'pm.pr.gov.br'}`} />
          </Field>
          <p className="text-sm text-slate-500">Enviaremos um link para você criar uma nova senha.</p>
        </Sheet>
      )}
    </div>
  );
}

/* ---------- Cadastro aguardando aprovação ---------- */
export function PendingScreen() {
  const { user, run, refresh } = useApp();
  return (
    <div className="min-h-screen flex flex-col">
      <div className="hdr text-white px-6 pt-10 pb-8">
        <div className="max-w-sm mx-auto flex items-center gap-4">
          <Logo height={64} />
          <div>
            <h1 className="font-display text-[34px] leading-none font-bold tracking-tight">{SETTINGS.appTitle}</h1>
            <p className="text-gold-300 mt-1.5 text-[16px] font-medium">{SETTINGS.appSubtitle}</p>
          </div>
        </div>
      </div>
      <div className="flex-1 px-4 pt-6">
        <div className="max-w-sm mx-auto bg-white rounded-2xl shadow-lg ring-1 ring-slate-200 border-t-4 border-gold-400 p-5 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 grid place-items-center mx-auto"><I.Clock size={28} /></div>
          <h2 className="font-display text-[26px] font-bold text-graphite-900">Cadastro aguardando aprovação</h2>
          <p className="text-sm text-slate-600">Olá, <b>{user.nomeGuerra}</b>. Seu cadastro ({user.email}) foi recebido. Um Gerente (Nível 2) ou Admin (Nível 1) precisa aprovar seu acesso.</p>
          <Btn variant="gold" className="w-full" onClick={() => run(() => refresh())}><I.Reset size={18} />Verificar novamente</Btn>
          <Btn variant="secondary" className="w-full" onClick={() => run(() => api.auth.logout())}><I.LogOut size={18} />Sair</Btn>
        </div>
      </div>
    </div>
  );
}

/* ---------- Definir nova senha (link de recuperação ou perfil) ---------- */
export function NewPasswordSheet({ onClose }) {
  const { run } = useApp();
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const [show, setShow] = useState(false);
  const diff = b && a !== b;
  const salvar = async () => {
    if (a !== b) return;
    const ok = await run(() => api.auth.updatePassword(a), 'Senha alterada com sucesso');
    if (ok) onClose();
  };
  return (
    <Sheet title="Definir nova senha" onClose={onClose} footer={<>
      <Btn variant="secondary" className="flex-1" onClick={onClose}><I.X size={18} />Cancelar</Btn>
      <Btn variant="gold" className="flex-1" disabled={!a || diff} onClick={salvar}><I.Save size={18} />Salvar</Btn>
    </>}>
      <Field label="Nova senha" icon={I.Lock} hint="Mínimo de 6 caracteres.">
        <input className={inputCls} type={show ? 'text' : 'password'} autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} />
      </Field>
      <Field label="Repita a nova senha" icon={I.Lock}>
        <input className={cx(inputCls, diff && 'border-red-400')} type={show ? 'text' : 'password'} autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} />
      </Field>
      {diff && <p className="text-sm text-red-600">As senhas não coincidem.</p>}
      <button type="button" onClick={() => setShow(!show)} className="text-sm font-semibold text-navy-700 inline-flex items-center gap-1.5">{show ? <I.EyeOff size={16} /> : <I.Eye size={16} />}{show ? 'Ocultar senhas' : 'Mostrar senhas'}</button>
    </Sheet>
  );
}
