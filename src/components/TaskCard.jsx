import { motion } from 'framer-motion';
import { Pencil, Trash2, UserCircle2 } from 'lucide-react';
import { STATES, PERIODS, urgency } from '../lib/constants';

export default function TaskCard({ task, areas, users, currentUserId, isAdmin, onEdit, onDelete, onChangeState }) {
  const area = areas.find(a => a.id === task.area_id);
  const u = urgency(task);
  const period = PERIODS.find(p => p.id === task.period);
  const assignee = users.find(usr => usr.id === task.assignee_id);
  const owner = users.find(usr => usr.id === task.owner_id);
  const canDelete = isAdmin || task.owner_id === currentUserId;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      className="bg-bg border border-border rounded-lg p-3 mb-2"
      style={{ borderLeft: `3px solid ${area?.color || '#334155'}` }}
    >
      <div className="text-sm font-medium leading-snug mb-1.5">{task.title}</div>
      {task.description && (
        <div className="text-xs text-muted mb-1.5">
          {task.description.slice(0, 80)}{task.description.length > 80 && '…'}
        </div>
      )}
      <div className="flex flex-wrap gap-1 mt-1.5">
        <span
          className="text-[10px] px-1.5 py-0.5 rounded font-semibold"
          style={{ background: (area?.color || '#334155') + '22', color: area?.color || '#94a3b8' }}
        >
          {area?.name || 'Sin área'}
        </span>
        <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-border/40 text-slate-300">
          {period?.label || '—'}
        </span>
        {u && (
          <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold" style={{ background: u.bg, color: u.color }}>
            {u.label}
          </span>
        )}
        {assignee && (
          <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-blue-500/15 text-blue-300 flex items-center gap-1">
            <UserCircle2 size={10} />{assignee.name}
          </span>
        )}
      </div>
      {isAdmin && owner && owner.id !== task.assignee_id && (
        <div className="text-[10px] text-muted mt-1">Creada por {owner.name}</div>
      )}
      <div className="flex gap-1 justify-end mt-2 items-center">
        <select
          value={task.state}
          onChange={e => onChangeState(task.id, e.target.value)}
          className="bg-panel border border-border text-text text-[11px] rounded px-2 py-1"
        >
          {STATES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <button
          onClick={() => onEdit(task)}
          className="p-1.5 rounded hover:bg-panel text-muted hover:text-white transition-colors"
          aria-label="Editar"
        >
          <Pencil size={12} />
        </button>
        {canDelete && (
          <button
            onClick={() => onDelete(task.id)}
            className="p-1.5 rounded hover:bg-panel text-muted hover:text-red-400 transition-colors"
            aria-label="Eliminar"
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>
    </motion.div>
  );
}
