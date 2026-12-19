import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import TaskCard from './TaskCard';

const COL_META = {
  'To Do': {
    emoji: '📋',
    bg: 'bg-col-todo',
    dot: 'bg-ink-faint',
  },
  'In Progress': {
    emoji: '⚡',
    bg: 'bg-col-progress',
    dot: 'bg-pri-med',
  },
  Done: {
    emoji: '✓',
    bg: 'bg-col-done',
    dot: 'bg-pri-low',
  },
};

export default function Column({ title, tasks, onTaskClick, onTaskEdit }) {
  const { setNodeRef, isOver } = useDroppable({
    id: title,
    data: { type: 'column', column: title },
  });

  const meta = COL_META[title] || COL_META['To Do'];
  const taskIds = tasks.map((t) => t.id);

  return (
    <div
      className={`flex flex-col rounded-xl transition-shadow duration-200 ${
        isOver ? 'ring-2 ring-accent/30' : ''
      }`}
    >
      {/* Column header */}
      <div className="flex items-center gap-2 px-1 pb-3">
        <span
          className={`w-6 h-6 rounded-md flex items-center justify-center text-xs ${meta.bg}`}
        >
          {title === 'Done' ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="2,6 5,9 10,3"/>
            </svg>
          ) : (
            meta.emoji
          )}
        </span>
        <h2 className="text-[13px] font-semibold text-ink tracking-tight">{title}</h2>
        <span className="ml-auto text-[12px] text-ink-faint font-medium tabular-nums">
          {tasks.length}
        </span>
      </div>

      {/* Task list */}
      <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className="flex-1 space-y-2 min-h-[80px]"
        >
          {tasks.length === 0 ? (
            <div
              className={`border border-dashed rounded-lg py-10 text-center transition-colors ${
                isOver
                  ? 'border-accent/40 bg-accent/[0.03]'
                  : 'border-border text-ink-faint'
              }`}
            >
              <p className="text-[13px]">{isOver ? 'Drop here' : 'No tasks'}</p>
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onClick={onTaskClick}
                onEdit={onTaskEdit}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}
