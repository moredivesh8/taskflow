import React, { useState } from 'react';
import { MoreVertical, Trash2, Copy, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Member, TaskItem, TaskStatus } from '../types';
import { RadialProgress } from './RadialProgress';

interface TaskCardProps {
  task: TaskItem;
  members: Member[];
  onSelect: (task: TaskItem) => void;
  onMove: (taskId: string, status: TaskStatus) => void;
  onDuplicate: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
}

export function computeTaskPercent(task: TaskItem): number {
  if (task.status === 'done' && task.subtasks.length === 0) return 100;
  if (task.subtasks.length === 0) return task.status === 'review' ? 80 : task.status === 'in_progress' ? 50 : 15;
  const completed = task.subtasks.filter((s) => s.completed).length;
  return Math.round((completed / task.subtasks.length) * 100);
}

const PRIORITY_DOT: Record<TaskItem['priority'], string> = {
  Urgent: 'bg-amber-400',
  High: 'bg-[#C5B889]',
  Medium: 'bg-[#A9B58A]',
  Low: 'bg-[#6E7166]',
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  members,
  onSelect,
  onMove,
  onDuplicate,
  onDelete,
  onDragStart,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const percent = computeTaskPercent(task);
  const assignees = task.assigneeIds
    .map((id) => members.find((m) => m.id === id))
    .filter((m): m is Member => Boolean(m));

  const isHighlighted = Boolean(task.highlighted);

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      onClick={() => onSelect(task)}
      className={`group relative rounded-2xl p-4 cursor-pointer transition-all duration-200 select-none ${
        isHighlighted
          ? 'bg-[#171C14] border border-[#C5B889]/55 shadow-[0_0_24px_rgba(197,184,137,0.12)] hover:border-[#C5B889]'
          : 'bg-[#141812] border border-[rgba(201,195,157,0.14)] hover:border-[rgba(201,195,157,0.32)] hover:bg-[#171C14]'
      }`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[14px] font-semibold text-[#EAE8DD] leading-snug group-hover:text-[#DDD2A8] transition-colors">
          {task.title}
        </h3>

        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="p-1 rounded-lg text-[#6E7166] hover:text-[#EAE8DD] hover:bg-[#232820] transition-colors"
            aria-label="Task actions"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div
              onMouseLeave={() => setMenuOpen(false)}
              className="absolute right-0 mt-1 w-44 rounded-xl bg-[#12150F] border border-[rgba(201,195,157,0.22)] shadow-2xl py-1.5 z-30 text-xs"
            >
              {task.status !== 'done' && (
                <button
                  onClick={() => {
                    onMove(task.id, 'done');
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-1.5 text-left text-[#A9B58A] hover:bg-[#191D16] flex items-center gap-2"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Done</span>
                </button>
              )}
              {(['backlog', 'in_progress', 'review'] as TaskStatus[])
                .filter((s) => s !== task.status)
                .map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      onMove(task.id, s);
                      setMenuOpen(false);
                    }}
                    className="w-full px-3 py-1.5 text-left text-[#EAE8DD] hover:bg-[#191D16] flex items-center gap-2"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-[#A5A79D]" />
                    <span>
                      Move to{' '}
                      {s === 'backlog'
                        ? 'Backlog'
                        : s === 'in_progress'
                        ? 'In Progress'
                        : 'Review'}
                    </span>
                  </button>
                ))}
              <button
                onClick={() => {
                  onDuplicate(task.id);
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-[#EAE8DD] hover:bg-[#191D16] flex items-center gap-2"
              >
                <Copy className="w-3.5 h-3.5 text-[#A5A79D]" />
                <span>Duplicate</span>
              </button>
              <div className="my-1 border-t border-[rgba(201,195,157,0.1)]" />
              <button
                onClick={() => {
                  onDelete(task.id);
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-rose-300 hover:bg-[#191D16] flex items-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="mt-1.5 text-xs text-[#A5A79D] leading-relaxed line-clamp-2">
        {task.description}
      </p>

      {/* Status + Hashtag Pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#4E5C3E]/55 border border-[#A9B58A]/35 text-[11px] font-medium text-[#DDE6C7]">
          <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[task.priority]}`} />
          {task.priority}
        </span>

        {task.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="px-2 py-0.5 rounded-full bg-[#1D221A] border border-[rgba(201,195,157,0.14)] text-[11px] font-mono text-[#A5A79D]"
          >
            {tag.startsWith('#') ? tag : `#${tag}`}
          </span>
        ))}
      </div>

      {/* Footer: Avatars & Radial Progress Ring */}
      <div className="mt-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center -space-x-2">
          {assignees.slice(0, 3).map((member) => (
            <div
              key={member.id}
              title={`${member.name} (${member.role})`}
              className="w-7 h-7 rounded-full border-2 border-[#141812] flex items-center justify-center text-[10px] font-semibold text-[#0B0D0A] shadow-sm"
              style={{ backgroundColor: member.avatarColor }}
            >
              {member.initials}
            </div>
          ))}
          {assignees.length > 3 && (
            <div className="w-7 h-7 rounded-full border-2 border-[#141812] bg-[#232820] flex items-center justify-center text-[10px] font-mono text-[#EAE8DD]">
              +{assignees.length - 3}
            </div>
          )}
        </div>

        <RadialProgress
          percent={percent}
          accent={percent >= 70 || task.status === 'done' ? 'sage' : 'champagne'}
        />
      </div>
    </div>
  );
};
