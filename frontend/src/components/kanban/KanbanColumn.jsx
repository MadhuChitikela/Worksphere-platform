import React from 'react';
import { Plus } from 'lucide-react';
import { KanbanCard } from './KanbanCard';

const columnStyles = {
  todo: {
    accent: 'bg-slate-500',
    headerBg: 'bg-slate-100/80',
    title: 'To Do',
  },
  in_progress: {
    accent: 'bg-blue-600',
    headerBg: 'bg-blue-50/80',
    title: 'In Progress',
  },
  review: {
    accent: 'bg-purple-600',
    headerBg: 'bg-purple-50/80',
    title: 'Review',
  },
  completed: {
    accent: 'bg-emerald-600',
    headerBg: 'bg-emerald-50/80',
    title: 'Completed',
  },
};

export const KanbanColumn = ({
  status,
  tasks = [],
  onTaskClick,
  onMoveStatus,
  onAddTask,
  canCreateTask,
}) => {
  const colConfig = columnStyles[status] || {
    accent: 'bg-slate-500',
    headerBg: 'bg-slate-100',
    title: status,
  };

  return (
    <div className="flex flex-col bg-slate-100/70 rounded-2xl p-3 min-w-[280px] max-w-[340px] flex-1 border border-slate-200/80">
      {/* Column Header */}
      <div className="flex items-center justify-between pb-3 px-1">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${colConfig.accent}`} />
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            {colConfig.title}
          </h3>
          <span className="text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-full shadow-2xs border border-slate-200">
            {tasks.length}
          </span>
        </div>

        {canCreateTask && (
          <button
            onClick={() => onAddTask(status)}
            className="p-1 text-slate-400 hover:text-blue-600 hover:bg-white rounded-md transition-colors"
            title={`Add task to ${colConfig.title}`}
          >
            <Plus className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Task List */}
      <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
        {tasks.map((task) => (
          <KanbanCard
            key={task.id}
            task={task}
            onTaskClick={onTaskClick}
            onMoveStatus={onMoveStatus}
          />
        ))}

        {tasks.length === 0 && (
          <div className="py-8 text-center border-2 border-dashed border-slate-200/80 rounded-xl bg-white/40">
            <p className="text-xs text-slate-400">No tasks in this column</p>
          </div>
        )}
      </div>
    </div>
  );
};
