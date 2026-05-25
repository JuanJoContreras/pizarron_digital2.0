import { useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';

export default function Auth() {
  const [mode, setMode] = useState('signin'); // signin | signup
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError(''); setMsg(''); setLoading(true);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { name } }
        });
        if (error) throw error;
        setMsg('Cuenta creada. Revisa tu email si tiene confirmación activada, o inicia sesión ya.');
        setMode('signin');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-5">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-panel border border-border rounded-2xl p-8"
      >
        <h1 className="font-serif text-3xl mb-2">Pizarrón</h1>
        <p className="text-sm text-muted mb-6">
          {mode === 'signin' ? 'Inicia sesión para continuar' : 'Crea tu cuenta'}
        </p>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="text-[11px] text-muted uppercase tracking-wide block mb-1.5">Nombre</label>
              <input
                type="text" required value={name} onChange={e => setName(e.target.value)}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2.5 text-sm"
              />
            </div>
          )}
          <div>
            <label className="text-[11px] text-muted uppercase tracking-wide block mb-1.5">Email</label>
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] text-muted uppercase tracking-wide block mb-1.5">Contraseña</label>
            <input
              type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2.5 text-sm"
            />
          </div>

          {error && <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded p-2">{error}</div>}
          {msg && <div className="text-xs text-lime-400 bg-lime-500/10 border border-lime-500/30 rounded p-2">{msg}</div>}

          <button
            type="submit" disabled={loading}
            className="w-full bg-accent text-bg px-4 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {loading ? 'Procesando...' : (mode === 'signin' ? 'Iniciar sesión' : 'Crear cuenta')}
          </button>
        </form>

        <button
          onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setMsg(''); }}
          className="w-full text-sm text-muted hover:text-white mt-4 text-center"
        >
          {mode === 'signin' ? '¿No tienes cuenta? Crear una' : '¿Ya tienes cuenta? Iniciar sesión'}
        </button>
      </motion.div>
    </div>
  );
}
