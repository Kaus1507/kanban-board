import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTasks } from '../context/TaskContext';

const PRI_LABEL = {
  low: { text: 'Low', className: 'text-pri-low bg-pri-low/10' },
  medium: { text: 'Med', className: 'text-pri-med bg-pri-med/10' },
  high: { text: 'High', className: 'text-pri-high bg-pri-high/10' },
};

export default function TaskCard({ task, onClick, onEdit }) {
  const { deleteTask } = useTasks();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: 'task', task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const handleDelete = (e) => { e.stopPropagation(); deleteTask(task.id); };
  const handleEdit = (e) => { e.stopPropagation(); onEdit(task); };

  const pri = PRI_LABEL[task.priority] || PRI_LABEL.medium;
  const isOverdue = task.deadline && new Date(task.deadline) < new Date() && task.status !== 'Done';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(task)}
      className={`group bg-surface border border-border rounded-lg p-3.5 cursor-grab active:cursor-grabbing
        hover:border-border-strong hover:shadow-sm transition-all duration-150
        ${isDragging ? 'shadow-lg ring-1 ring-accent/20' : ''}`}
    >
      {/* Title row */}
      <div className="flex items-start justify-between gap-2 mb-1">
        <h3 className="text-[13px] font-medium text-ink leading-snug line-clamp-2 flex-1">
          {task.title}
        </h3>

        {/* Hover actions */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 -mt-0.5 -mr-1">
          <button
            onClick={handleEdit}
            className="p-1 text-ink-faint hover:text-accent rounded transition-colors"
            title="Edit"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 3a2.85 2.83 0 114 4L7.5 20.5 2 22l1.5-5.5z"/>
            </svg>
          </button>
          <button
            onClick={handleDelete}
            className="p-1 text-ink-faint hover:text-pri-high rounded transition-colors"
            title="Delete"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Description */}
      {task.description && (
        <p className="text-[12px] text-ink-muted leading-relaxed line-clamp-2 mb-2.5">
          {task.description}
        </p>
      )}

      {/* Bottom meta row */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Priority */}
        <span className={`inline-block px-1.5 py-[1px] rounded text-[10px] font-semibold uppercase tracking-wider ${pri.className}`}>
          {pri.text}
        </span>

        {/* Tags */}
        {task.tags?.slice(0, 2).map((tag, i) => (
          <span
            key={i}
            className="px-1.5 py-[1px] bg-tag-bg text-tag-text rounded text-[10px] font-medium"
          >
            {tag}
          </span>
        ))}
        {task.tags?.length > 2 && (
          <span className="text-[10px] text-ink-faint">+{task.tags.length - 2}</span>
        )}

        {/* Deadline */}
        {task.deadline && (
          <span className={`ml-auto flex items-center gap-1 text-[11px] ${isOverdue ? 'text-pri-high font-medium' : 'text-ink-faint'}`}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            {new Date(task.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        )}
      </div>
    </div>
  );
}
