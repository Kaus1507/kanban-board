import { useState } from 'react';
import { useTasks } from '../context/TaskContext';

const PRI = {
  low: { label: 'Low', cls: 'text-pri-low bg-pri-low/10' },
  medium: { label: 'Medium', cls: 'text-pri-med bg-pri-med/10' },
  high: { label: 'High', cls: 'text-pri-high bg-pri-high/10' },
};

export default function TaskModal({ task, onClose, onEdit }) {
  const { updateTask, deleteTask, columns } = useTasks();
  const [editing, setEditing] = useState(false);
  const [data, setData] = useState({
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    tags: task.tags?.join(', ') || '',
    deadline: task.deadline || '',
  });

  const save = () => {
    updateTask(task.id, {
      ...data,
      tags: data.tags ? data.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    });
    setEditing(false);
  };

  const remove = () => { deleteTask(task.id); onClose(); };
  const set = (k) => (e) => setData({ ...data, [k]: e.target.value });
  const pri = PRI[task.priority] || PRI.medium;

  return (
    <div className="fixed inset-0 bg-black/25 flex items-start justify-center z-50 pt-[10vh] px-4" onClick={onClose}>
      <div
        className="bg-surface border border-border rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-y-auto scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-border sticky top-0 bg-surface rounded-t-xl z-10">
          <div className="flex items-center gap-2 text-[12px] text-ink-muted">
            <span className={`w-1.5 h-1.5 rounded-full ${
              task.status === 'Done' ? 'bg-pri-low' : task.status === 'In Progress' ? 'bg-pri-med' : 'bg-ink-faint'
            }`}/>
            {task.status}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setEditing(!editing)} className="p-1.5 text-ink-faint hover:text-accent rounded transition-colors cursor-pointer" title="Edit">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 3a2.85 2.83 0 114 4L7.5 20.5 2 22l1.5-5.5z"/>
              </svg>
            </button>
            <button onClick={remove} className="p-1.5 text-ink-faint hover:text-pri-high rounded transition-colors cursor-pointer" title="Delete">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
              </svg>
            </button>
            <div className="w-px h-4 bg-border mx-1"/>
            <button onClick={onClose} className="p-1.5 text-ink-faint hover:text-ink rounded transition-colors cursor-pointer">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        <div className="p-5">
          {editing ? (
            /* ── Inline edit ── */
            <div className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-ink-muted mb-1">Title</label>
                <input value={data.title} onChange={set('title')} className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"/>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-ink-muted mb-1">Description</label>
                <textarea value={data.description} onChange={set('description')} rows={4} className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent resize-none"/>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-ink-muted mb-1">Status</label>
                  <select value={data.status} onChange={set('status')} className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer">
                    {columns.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink-muted mb-1">Priority</label>
                  <select value={data.priority} onChange={set('priority')} className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-ink-muted mb-1">Tags</label>
                <input value={data.tags} onChange={set('tags')} placeholder="comma separated" className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink placeholder-ink-faint bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30"/>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-ink-muted mb-1">Deadline</label>
                <input type="date" value={data.deadline} onChange={set('deadline')} className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer"/>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setEditing(false)} className="flex-1 px-3 py-2 border border-border rounded-lg text-[13px] font-medium text-ink-muted hover:bg-surface-hover transition-colors cursor-pointer">Cancel</button>
                <button onClick={save} className="flex-1 px-3 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-[13px] font-medium transition-colors cursor-pointer">Save</button>
              </div>
            </div>
          ) : (
            /* ── View ── */
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-ink leading-snug mb-1.5">{task.title}</h2>
                <p className="text-[13px] text-ink-muted leading-relaxed whitespace-pre-wrap">
                  {task.description || 'No description'}
                </p>
              </div>

              {/* Properties grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="border border-border rounded-lg p-3">
                  <p className="text-[11px] text-ink-faint uppercase tracking-wider mb-1">Priority</p>
                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${pri.cls}`}>{pri.label}</span>
                </div>
                <div className="border border-border rounded-lg p-3">
                  <p className="text-[11px] text-ink-faint uppercase tracking-wider mb-1">Status</p>
                  <p className="text-[13px] text-ink font-medium">{task.status}</p>
                </div>
              </div>

              {/* Tags */}
              {task.tags?.length > 0 && (
                <div>
                  <p className="text-[11px] text-ink-faint uppercase tracking-wider mb-2">Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {task.tags.map((tag, i) => (
                      <span key={i} className="px-2 py-0.5 bg-tag-bg text-tag-text rounded text-[11px] font-medium">{tag}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Deadline */}
              {task.deadline && (
                <div>
                  <p className="text-[11px] text-ink-faint uppercase tracking-wider mb-1">Deadline</p>
                  <p className="text-[13px] text-ink">
                    {new Date(task.deadline).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
              )}

              {/* Footer */}
              <p className="text-[11px] text-ink-faint pt-2 border-t border-border">
                Created {new Date(task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
