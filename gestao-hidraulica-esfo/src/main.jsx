import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { supabaseConfigurado } from './lib/supabase';
import './index.css';

function FaltaConfiguracao() {
  return (
    <div style={{ maxWidth: 520, margin: '60px auto', padding: 24, fontFamily: 'Roboto, system-ui, sans-serif', color: '#111d44' }}>
      <h1 style={{ fontSize: 22 }}>Configuração do Supabase não encontrada</h1>
      <p>Crie as variáveis <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> (arquivo <code>.env</code> no computador, ou
        em <b>Vercel → Settings → Environment Variables</b>) e publique novamente.</p>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {supabaseConfigurado ? <App /> : <FaltaConfiguracao />}
  </React.StrictMode>
);
