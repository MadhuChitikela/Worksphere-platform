import React from 'react';
import { Calendar, Clock, MessageSquare, ChevronRight, User } from 'lucide-react';
import { Badge } from '../common/Badge';

export const KanbanCard = ({ task, onTaskClick, onMoveStatus }) => {
  const isOverdue =
    task.due_date &&
    new Date(task.due_date) < new Date() &&
    task.status !== 'completed';

  return (
    <div
      onClick={() => onTaskClick(task)}
      className="group bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer relative"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <Badge variant={task.priority} dot>
          {task.priority.toUpperCase()}
        </Badge>
        {task.project && (
          <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
            {task.project.key || 'TASK'}
          </span>
        )}
      </div>

      <h4 className="text-xs font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 mb-1.5">
        {task.title}
      </h4>

      {task.description && (
        <p className="text-[11px] text-slate-500 line-clamp-2 mb-3">
          {task.description}
        </p>
      )}

      {/* Meta Bar */}
      <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          {task.due_date && (
            <div
              className={`flex items-center gap-1 ${
                isOverdue ? 'text-rose-600 font-bold' : 'text-slate-500'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            </div>
          )}

          {task.estimated_hours > 0 && (
            <div className="flex items-center gap-1 text-slate-500">
              <Clock className="w-3.5 h-3.5" />
              <span>{task.estimated_hours}h</span>
            </div>
          )}
        </div>

        {/* Assignee Avatar */}
        <div className="flex items-center">
          {task.assignee ? (
            <img
              src={
                task.assignee.avatar_url ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  task.assignee.full_name
                )}&background=0D8ABC&color=fff`
              }
              alt={task.assignee.full_name}
              title={task.assignee.full_name}
              className="w-6 h-6 rounded-full border border-white shadow-xs"
            />
          ) : (
            <div
              className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400"
              title="Unassigned"
            >
              <User className="w-3.5 h-3.5" />
            </div>
          )}
        </div>
      </div>

      {/* Quick Move Status Popover/Trigger on hover */}
      <div className="mt-2.5 pt-2 border-t border-slate-50 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Move to:</span>
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {['todo', 'in_progress', 'review', 'completed']
            .filter((st) => st !== task.status)
            .map((st) => (
              <button
                key={st}
                onClick={() => onMoveStatus(task.id, st)}
                className="text-[10px] bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-slate-600 px-1.5 py-0.5 rounded transition-colors font-medium"
              >
                {st === 'todo'
                  ? 'To Do'
                  : st === 'in_progress'
                  ? 'Progress'
                  : st === 'review'
                  ? 'Review'
                  : 'Done'}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};
