import { useState } from 'react';
import { useTasks } from '../context/TaskContext';

export default function TaskForm({ onClose, editTask }) {
  const { addTask, updateTask, columns } = useTasks();
  const [formData, setFormData] = useState({
    title: editTask?.title || '',
    description: editTask?.description || '',
    status: editTask?.status || 'To Do',
    priority: editTask?.priority || 'medium',
    tags: editTask?.tags?.join(', ') || '',
    deadline: editTask?.deadline || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    const taskData = {
      ...formData,
      tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    };

    if (editTask) {
      updateTask(editTask.id, taskData);
    } else {
      addTask(taskData);
    }
    onClose();
  };

  const set = (key) => (e) => setFormData({ ...formData, [key]: e.target.value });

  return (
    <div className="fixed inset-0 bg-black/25 flex items-start justify-center z-50 pt-[12vh] px-4" onClick={onClose}>
      <div
        className="bg-surface border border-border rounded-xl shadow-xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-0">
          <h2 className="text-[15px] font-semibold text-ink">
            {editTask ? 'Edit task' : 'New task'}
          </h2>
          <button onClick={onClose} className="text-ink-faint hover:text-ink p-1 -mr-1 rounded transition-colors cursor-pointer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-[12px] font-medium text-ink-muted mb-1">Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={set('title')}
              placeholder="What needs to be done?"
              className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink placeholder-ink-faint bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-shadow"
              autoFocus
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[12px] font-medium text-ink-muted mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={set('description')}
              placeholder="Add some details…"
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink placeholder-ink-faint bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-shadow resize-none"
            />
          </div>

          {/* Status + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-ink-muted mb-1">Status</label>
              <select
                value={formData.status}
                onChange={set('status')}
                className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent cursor-pointer"
              >
                {columns.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-ink-muted mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={set('priority')}
                className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent cursor-pointer"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-[12px] font-medium text-ink-muted mb-1">
              Tags <span className="text-ink-faint font-normal">— comma separated</span>
            </label>
            <input
              type="text"
              value={formData.tags}
              onChange={set('tags')}
              placeholder="design, frontend"
              className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink placeholder-ink-faint bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-shadow"
            />
          </div>

          {/* Deadline */}
          <div>
            <label className="block text-[12px] font-medium text-ink-muted mb-1">Deadline</label>
            <input
              type="date"
              value={formData.deadline}
              onChange={set('deadline')}
              className="w-full px-3 py-2 border border-border rounded-lg text-[13px] text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent cursor-pointer"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-3 py-2 border border-border rounded-lg text-[13px] font-medium text-ink-muted hover:bg-surface-hover transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-3 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-[13px] font-medium transition-colors cursor-pointer"
            >
              {editTask ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
