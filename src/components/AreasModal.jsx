import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function AreasModal({ areas, onSave, onClose }) {
  const [local, setLocal] = useState(JSON.parse(JSON.stringify(areas)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function update(i, field, value) {
    const copy = [...local];
    copy[i] = { ...copy[i], [field]: value };
    setLocal(copy);
  }

  async function handleSave() {
    setSaving(true); setError('');
    try { await onSave(local); }
    catch (e) { setError(e.message || 'Error'); }
    finally { setSaving(false); }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className="bg-panel border border-border rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="font-serif text-xl">Empresas / Áreas</h2>
          <button onClick={onClose} className="text-muted hover:text-white p-1"><X size={18} /></button>
        </div>
        <p className="text-xs text-muted mb-4">Solo administradores. Cambios visibles para todos.</p>
        {local.map((a, i) => (
          <div key={a.id} className="flex gap-2 mb-2.5 items-center">
            <input type="color" value={a.color} onChange={e => update(i, 'color', e.target.value)}
              className="w-10 h-9 bg-transparent border-none cursor-pointer p-0" />
            <input type="text" value={a.name} onChange={e => update(i, 'name', e.target.value)}
              className="flex-1 bg-bg border border-border rounded-lg px-3 py-2 text-sm" />
          </div>
        ))}
        {error && <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded p-2 mt-2">{error}</div>}
        <div className="flex gap-2 justify-end mt-5">
          <button onClick={onClose} className="bg-border text-text px-4 py-2 rounded-lg text-sm font-semibold">Cancelar</button>
          <button onClick={handleSave} disabled={saving} className="bg-accent text-bg px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
