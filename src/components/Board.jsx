import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useTasks } from '../context/TaskContext';
import Column from './Column';
import TaskCard from './TaskCard';
import TaskForm from './TaskForm';
import TaskModal from './TaskModal';

export default function Board() {
  const { tasks, columns, moveTask, reorderTasks, getTasksByStatus } = useTasks();
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [activeTask, setActiveTask] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const handleDragStart = (event) => {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task);
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeTaskData = tasks.find((t) => t.id === active.id);
    if (!activeTaskData) return;

    let targetColumn;
    if (columns.includes(over.id)) {
      targetColumn = over.id;
    } else {
      const overTask = tasks.find((t) => t.id === over.id);
      if (overTask) targetColumn = overTask.status;
    }

    if (targetColumn && activeTaskData.status !== targetColumn) {
      moveTask(active.id, targetColumn, { persist: false });
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    const draggedOrigin = activeTask;
    setActiveTask(null);
    if (!over) return;

    const activeTaskData = tasks.find((t) => t.id === active.id);
    if (!activeTaskData) return;

    if (!columns.includes(over.id)) {
      const overTaskData = tasks.find((t) => t.id === over.id);
      if (overTaskData && activeTaskData.status === overTaskData.status) {
        const columnTasks = tasks.filter((t) => t.status === activeTaskData.status);
        const oldIndex = columnTasks.findIndex((t) => t.id === active.id);
        const newIndex = columnTasks.findIndex((t) => t.id === over.id);
        if (oldIndex !== newIndex) {
          const reordered = arrayMove(columnTasks, oldIndex, newIndex);
          const otherTasks = tasks.filter((t) => t.status !== activeTaskData.status);
          reorderTasks([...otherTasks, ...reordered]);
          return;
        }
      }
    }

    if (draggedOrigin && draggedOrigin.status !== activeTaskData.status) {
      reorderTasks(tasks);
    }
  };

  const handleTaskClick = (task) => setSelectedTask(task);
  const handleTaskEdit = (task) => { setEditTask(task); setShowForm(true); };
  const handleCloseForm = () => { setShowForm(false); setEditTask(null); };

  const doneCount = tasks.filter((t) => t.status === 'Done').length;
  const progress = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Header ── */}
      <header className="bg-surface border-b border-border sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
          {/* Left: Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="2" width="3" height="10" rx="1" fill="white"/>
                <rect x="5.5" y="1" width="3" height="12" rx="1" fill="white" opacity=".7"/>
                <rect x="10" y="3" width="3" height="8" rx="1" fill="white" opacity=".5"/>
              </svg>
            </div>
            <span className="font-semibold text-[15px] text-ink tracking-tight">TaskFlow</span>
          </div>

          {/* Right: Stats + Add */}
          <div className="flex items-center gap-5">
            {/* Progress pill */}
            <div className="hidden sm:flex items-center gap-3 text-[13px] text-ink-muted">
              <span>{tasks.length} tasks</span>
              <span className="text-border">·</span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <span className="text-accent font-medium">{progress}%</span>
              </div>
            </div>

            <button
              onClick={() => { setEditTask(null); setShowForm(true); }}
              className="h-8 px-3.5 bg-accent hover:bg-accent-hover text-white text-[13px] font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="7" y1="2" x2="7" y2="12"/><line x1="2" y1="7" x2="12" y2="7"/>
              </svg>
              <span className="hidden sm:inline">Add task</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Board ── */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-5 sm:px-8 py-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {columns.map((col) => (
              <Column
                key={col}
                title={col}
                tasks={getTasksByStatus(col)}
                onTaskClick={handleTaskClick}
                onTaskEdit={handleTaskEdit}
              />
            ))}
          </div>

          <DragOverlay dropAnimation={null}>
            {activeTask ? (
              <div className="rotate-[2deg] opacity-90">
                <TaskCard task={activeTask} onClick={() => {}} onEdit={() => {}} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>

      {/* ── Modals ── */}
      {showForm && <TaskForm onClose={handleCloseForm} editTask={editTask} />}
      {selectedTask && (
        <TaskModal
          task={tasks.find((t) => t.id === selectedTask.id) || selectedTask}
          onClose={() => setSelectedTask(null)}
          onEdit={(task) => { setSelectedTask(null); handleTaskEdit(task); }}
        />
      )}
    </div>
  );
}
