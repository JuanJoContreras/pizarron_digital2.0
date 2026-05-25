import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Building2, Mail, LogOut, Search, RefreshCw, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import TaskCard from './TaskCard';
import TaskModal from './TaskModal';
import AreasModal from './AreasModal';
import { STATES, PERIODS, urgency, getReminderTasks, daysUntil } from '../lib/constants';

export default function Board({ session, profile, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [areas, setAreas] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState({ area: 'all', state: 'all', period: 'all', assignee: 'all', search: '' });
  const [view, setView] = useState('kanban');
  const [taskModal, setTaskModal] = useState(null);
  const [areasModal, setAreasModal] = useState(false);

  const isAdmin = profile.role === 'admin';
  const userId = session.user.id;

  async function loadAll() {
    setLoading(true); setError('');
    try {
      const [tRes, aRes, uRes] = await Promise.all([
        supabase.from('tasks').select('*').order('created_at', { ascending: false }),
        supabase.from('areas').select('*').order('name'),
        supabase.from('profiles').select('id,name,email,role').order('name'),
      ]);
      if (tRes.error) throw tRes.error;
      if (aRes.error) throw aRes.error;
      if (uRes.error) throw uRes.error;
      setTasks(tRes.data || []);
      setAreas(aRes.data || []);
      setUsers(uRes.data || []);

      // Auto-marcar retrasadas
      const overdue = (tRes.data || []).filter(t => {
        if (['finalizada', 'pausada', 'retrasada'].includes(t.state)) return false;
        const d = daysUntil(t.due_date);
        return d !== null && d < 0;
      });
      if (overdue.length > 0) {
        await Promise.all(overdue.map(t =>
          supabase.from('tasks').update({ state: 'retrasada' }).eq('id', t.id)
        ));
        // recargar
        const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
        setTasks(data || []);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  // Realtime: escuchar cambios
  useEffect(() => {
    const channel = supabase
      .channel('tasks-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => loadAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'areas' }, () => loadAll())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line
  }, []);

  const filtered = useMemo(() => {
    return tasks.filter(t => {
      if (filter.area !== 'all' && t.area_id !== filter.area) return false;
      if (filter.state !== 'all' && t.state !== filter.state) return false;
      if (filter.period !== 'all' && t.period !== filter.period) return false;
      if (filter.assignee !== 'all' && t.assignee_id !== filter.assignee) return false;
      if (filter.search && !t.title.toLowerCase().includes(filter.search.toLowerCase())) return false;
      return true;
    });
  }, [tasks, filter]);

  const stats = useMemo(() => {
    const s = { total: tasks.length };
    STATES.forEach(st => { s[st.id] = tasks.filter(t => t.state === st.id).length; });
    return s;
  }, [tasks]);

  const remCount = useMemo(() => getReminderTasks(tasks.filter(t => t.assignee_id === userId || t.owner_id === userId)).length, [tasks, userId]);

  async function saveTask(form) {
    const payload = {
      title: form.title,
      description: form.description,
      area_id: form.area_id,
      period: form.period,
      state: form.state,
      due_date: form.due_date || null,
      assignee_id: form.assignee_id || null,
    };
    if (form.id) {
      const { error } = await supabase.from('tasks').update(payload).eq('id', form.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('tasks').insert({ ...payload, owner_id: userId });
      if (error) throw error;
    }
    setTaskModal(null);
    loadAll();
  }

  async function deleteTask(id) {
    if (!confirm('¿Eliminar esta tarea?')) return;
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) { alert(error.message); return; }
    loadAll();
  }

  async function changeState(id, newState) {
    const { error } = await supabase.from('tasks').update({ state: newState }).eq('id', id);
    if (error) { alert(error.message); return; }
    setTasks(prev => prev.map(t => t.id === id ? { ...t, state: newState } : t));
  }

  async function saveAreas(newAreas) {
    // upsert todas
    const { error } = await supabase.from('areas').upsert(newAreas);
    if (error) throw error;
    setAreasModal(false);
    loadAll();
  }

  function sendReminderEmail() {
    const mine = tasks.filter(t => t.assignee_id === userId || t.owner_id === userId);
    const remTasks = getReminderTasks(mine);
    if (remTasks.length === 0) { alert('No hay tareas vencidas ni próximas.'); return; }
    const lines = remTasks.map(t => {
      const area = areas.find(a => a.id === t.area_id);
      const u = urgency(t);
      return `• [${u?.label || ''}] ${t.title} (${area?.name || '—'}) - vence ${t.due_date || 'sin fecha'}`;
    });
    const subject = encodeURIComponent(`Pizarrón ${profile.name}: ${remTasks.length} tarea(s) por atender`);
    const body = encodeURIComponent(`Resumen:\n\n${lines.join('\n')}\n\n— Pizarrón`);
    window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
  }

  return (
    <div className="max-w-[1400px] mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="font-serif text-2xl md:text-3xl flex items-center gap-2">
            Pizarrón
            {isAdmin && <Shield size={18} className="text-accent" title="Administrador" />}
          </div>
          <div className="text-xs text-muted mt-1">
            {tasks.length} tareas · {isAdmin ? 'vista admin (todas)' : 'tus tareas y asignadas'}
          </div>
        </motion.div>
        <div className="flex gap-2 flex-wrap items-center">
          <div className="bg-panel border border-border rounded-lg px-3 py-2 text-sm flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-accent"></span>
            {profile.name}
            <button onClick={onLogout} className="ml-1 text-muted hover:text-white" title="Cerrar sesión">
              <LogOut size={14} />
            </button>
          </div>
          <button onClick={loadAll} className="bg-border text-text px-3 py-2 rounded-lg text-sm font-semibold" title="Recargar">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          {isAdmin && (
            <button onClick={() => setAreasModal(true)}
              className="bg-border text-text px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5">
              <Building2 size={14} /> Empresas
            </button>
          )}
          <button onClick={sendReminderEmail} disabled={remCount === 0}
            className="bg-border text-text px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <Mail size={14} /> Resumen ({remCount})
          </button>
          <button onClick={() => setTaskModal({})}
            className="bg-accent text-bg px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5">
            <Plus size={14} /> Nueva tarea
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 mb-4 text-sm">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="flex gap-2 flex-wrap mb-5">
        {STATES.map(s => (
          <div key={s.id} className="bg-panel border border-border rounded-lg px-3.5 py-2 text-xs flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: s.color }}></span>
            {s.label}: <strong className="text-white">{stats[s.id]}</strong>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="bg-panel border border-border rounded-xl p-4 mb-5 flex gap-2.5 flex-wrap items-center">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="text" placeholder="Buscar..." value={filter.search}
            onChange={e => setFilter({ ...filter, search: e.target.value })}
            className="bg-bg border border-border rounded-lg pl-9 pr-3 py-2 text-sm min-w-[180px]" />
        </div>
        <select value={filter.area} onChange={e => setFilter({ ...filter, area: e.target.value })}
          className="bg-bg border border-border rounded-lg px-3 py-2 text-sm">
          <option value="all">Todas las empresas</option>
          {areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select value={filter.period} onChange={e => setFilter({ ...filter, period: e.target.value })}
          className="bg-bg border border-border rounded-lg px-3 py-2 text-sm">
          <option value="all">Todos los períodos</option>
          {PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <select value={filter.state} onChange={e => setFilter({ ...filter, state: e.target.value })}
          className="bg-bg border border-border rounded-lg px-3 py-2 text-sm">
          <option value="all">Todos los estados</option>
          {STATES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        {isAdmin && (
          <select value={filter.assignee} onChange={e => setFilter({ ...filter, assignee: e.target.value })}
            className="bg-bg border border-border rounded-lg px-3 py-2 text-sm">
            <option value="all">Todos los asignados</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}
        <div className="flex gap-0.5 bg-bg p-0.5 rounded-lg ml-auto">
          {[
            { id: 'kanban', label: 'Kanban' },
            { id: 'byArea', label: 'Por empresa' },
            { id: 'list', label: 'Lista' },
          ].map(v => (
            <button key={v.id} onClick={() => setView(v.id)}
              className={`px-3 py-1.5 rounded-md text-xs transition-colors ${view === v.id ? 'bg-border text-white' : 'text-muted hover:text-white'}`}>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vistas */}
      <AnimatePresence mode="wait">
        {view === 'kanban' && (
          <motion.div key="kanban" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {STATES.map(s => {
              const col = filtered.filter(t => t.state === s.id);
              return (
                <div key={s.id} className="bg-panel border border-border rounded-xl p-3.5 min-h-[280px]">
                  <div className="flex justify-between items-center pb-2.5 mb-3 border-b border-border">
                    <span className="text-sm font-semibold flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }}></span>
                      {s.label}
                    </span>
                    <span className="bg-bg rounded text-[11px] text-muted px-2 py-0.5">{col.length}</span>
                  </div>
                  <AnimatePresence>
                    {col.map(t => (
                      <TaskCard key={t.id} task={t} areas={areas} users={users}
                        currentUserId={userId} isAdmin={isAdmin}
                        onEdit={setTaskModal} onDelete={deleteTask} onChangeState={changeState} />
                    ))}
                  </AnimatePresence>
                  {col.length === 0 && <div className="text-center text-xs text-slate-600 py-5">—</div>}
                </div>
              );
            })}
          </motion.div>
        )}

        {view === 'byArea' && (
          <motion.div key="byArea" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {areas.map(a => {
              const col = filtered.filter(t => t.area_id === a.id);
              return (
                <div key={a.id} className="bg-panel border border-border rounded-xl p-3.5 min-h-[280px]" style={{ borderTop: `3px solid ${a.color}` }}>
                  <div className="flex justify-between items-center pb-2.5 mb-3 border-b border-border">
                    <span className="text-sm font-semibold" style={{ color: a.color }}>{a.name}</span>
                    <span className="bg-bg rounded text-[11px] text-muted px-2 py-0.5">{col.length}</span>
                  </div>
                  <AnimatePresence>
                    {col.map(t => (
                      <TaskCard key={t.id} task={t} areas={areas} users={users}
                        currentUserId={userId} isAdmin={isAdmin}
                        onEdit={setTaskModal} onDelete={deleteTask} onChangeState={changeState} />
                    ))}
                  </AnimatePresence>
                  {col.length === 0 && <div className="text-center text-xs text-slate-600 py-5">Sin tareas</div>}
                </div>
              );
            })}
          </motion.div>
        )}

        {view === 'list' && (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="bg-panel border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-bg">
                  <Th>Tarea</Th><Th>Empresa</Th><Th>Asignada a</Th><Th>Período</Th><Th>Vence</Th><Th>Estado</Th><Th></Th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan="7" className="text-center text-slate-600 py-8">Sin tareas</td></tr>
                ) : filtered.map(t => {
                  const area = areas.find(a => a.id === t.area_id);
                  const st = STATES.find(s => s.id === t.state);
                  const u = urgency(t);
                  const per = PERIODS.find(p => p.id === t.period);
                  const assignee = users.find(usr => usr.id === t.assignee_id);
                  const canDelete = isAdmin || t.owner_id === userId;
                  return (
                    <tr key={t.id} className="border-t border-border">
                      <td className="px-3 py-3 font-medium">{t.title}</td>
                      <td className="px-3 py-3">{area && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold" style={{ background: area.color + '33', color: area.color }}>{area.name}</span>
                      )}</td>
                      <td className="px-3 py-3 text-muted">{assignee?.name || '—'}</td>
                      <td className="px-3 py-3 text-muted">{per?.label || '—'}</td>
                      <td className="px-3 py-3 text-muted">
                        {t.due_date || '—'} {u && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold ml-1" style={{ background: u.bg, color: u.color }}>{u.label}</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <select value={t.state} onChange={e => changeState(t.id, e.target.value)}
                          className="bg-bg border rounded px-2 py-1 text-xs"
                          style={{ color: st.color, borderColor: st.color + '66' }}>
                          {STATES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <button onClick={() => setTaskModal(t)} className="text-muted hover:text-white px-1.5">✎</button>
                        {canDelete && <button onClick={() => deleteTask(t.id)} className="text-muted hover:text-red-400 px-1.5">✕</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {taskModal !== null && (
          <TaskModal task={taskModal} areas={areas} users={users}
            currentUserId={userId}
            onSave={saveTask} onClose={() => setTaskModal(null)} />
        )}
        {areasModal && (
          <AreasModal areas={areas} onSave={saveAreas} onClose={() => setAreasModal(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function Th({ children }) {
  return <th className="px-3 py-2.5 text-left text-[11px] text-muted uppercase tracking-wide font-medium">{children}</th>;
}
