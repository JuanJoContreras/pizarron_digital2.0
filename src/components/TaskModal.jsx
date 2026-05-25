import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { STATES, PERIODS } from '../lib/constants';

export default function TaskModal({ task, areas, users, currentUserId, onSave, onClose }) {
  const [form, setForm] = useState({
    id: task?.id || null,
    title: task?.title || '',
    description: task?.description || '',
    area_id: task?.area_id || areas[0]?.id || null,
    period: task?.period || 'diaria',
    state: task?.state || 'pendiente',
    due_date: task?.due_date || '',
    assignee_id: task?.assignee_id || currentUserId,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (!form.title.trim()) { setError('El título es obligatorio'); return; }
    setSaving(true); setError('');
    try {
      await onSave(form);
    } catch (e) {
      setError(e.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        onClick={e => e.stopPropagation()}
        className="bg-panel border border-border rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="font-serif text-xl">{task?.id ? 'Editar tarea' : 'Nueva tarea'}</h2>
          <button onClick={onClose} className="text-muted hover:text-white p-1"><X size={18} /></button>
        </div>

        <Field label="Título">
          <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} autoFocus
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm" />
        </Field>
        <Field label="Descripción">
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm min-h-[80px] resize-y" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Empresa">
            <select value={form.area_id || ''} onChange={e => setForm({ ...form, area_id: e.target.value })}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm">
              {areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Asignar a">
            <select value={form.assignee_id || ''} onChange={e => setForm({ ...form, assignee_id: e.target.value || null })}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm">
              <option value="">Sin asignar</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name}{u.id === currentUserId ? ' (yo)' : ''}</option>)}
            </select>
          </Field>
          <Field label="Período">
            <select value={form.period} onChange={e => setForm({ ...form, period: e.target.value })}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm">
              {PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </Field>
          <Field label="Estado">
            <select value={form.state} onChange={e => setForm({ ...form, state: e.target.value })}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm">
              {STATES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Vencimiento">
            <input type="date" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm" />
          </Field>
        </div>

        {error && <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded p-2 mt-3">{error}</div>}

        <div className="flex gap-2 justify-end mt-5">
          <button onClick={onClose} className="bg-border text-text px-4 py-2 rounded-lg text-sm font-semibold">Cancelar</button>
          <button onClick={submit} disabled={saving}
            className="bg-accent text-bg px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Field({ label, children }) {
  return (
    <div className="mb-3">
      <label className="text-[11px] text-muted uppercase tracking-wide block mb-1.5">{label}</label>
      {children}
    </div>
  );
}
