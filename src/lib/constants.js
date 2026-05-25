export const STATES = [
  { id: 'pendiente', label: 'Pendiente', color: '#64748b' },
  { id: 'iniciada', label: 'Iniciada', color: '#3b82f6' },
  { id: 'retrasada', label: 'Retrasada', color: '#ef4444' },
  { id: 'pausada', label: 'Pausada', color: '#f59e0b' },
  { id: 'finalizada', label: 'Finalizada', color: '#22c55e' },
];

export const PERIODS = [
  { id: 'diaria', label: 'Diaria' },
  { id: 'semanal', label: 'Semanal' },
  { id: 'mensual', label: 'Mensual' },
  { id: 'anual', label: 'Anual' },
];

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const target = new Date(dateStr); target.setHours(0,0,0,0);
  return Math.round((target - today) / 86400000);
}

export function urgency(task) {
  if (task.state === 'finalizada') return null;
  const d = daysUntil(task.due_date);
  if (d === null) return null;
  if (d < 0) return { label: `Vencido ${Math.abs(d)}d`, color: '#dc2626', bg: '#fee2e2' };
  if (d === 0) return { label: 'Hoy', color: '#b45309', bg: '#fef3c7' };
  if (d <= 2) return { label: `${d}d`, color: '#b45309', bg: '#fef3c7' };
  if (d <= 7) return { label: `${d}d`, color: '#0369a1', bg: '#e0f2fe' };
  return { label: `${d}d`, color: '#475569', bg: '#f1f5f9' };
}

export function getReminderTasks(tasks) {
  return tasks.filter(t => {
    if (t.state === 'finalizada') return false;
    const u = daysUntil(t.due_date);
    return u !== null && u <= 1;
  });
}
