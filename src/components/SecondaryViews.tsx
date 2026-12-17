import React from 'react';
import { CheckCircle2, Clock, Flame, Layers, Calendar as CalIcon, Mail } from 'lucide-react';
import { Member, TaskItem, TaskStatus } from '../types';
import { computeTaskPercent } from './TaskCard';
import { RadialProgress } from './RadialProgress';

interface ViewProps {
  tasks: TaskItem[];
  members: Member[];
  onSelectTask: (t: TaskItem) => void;
  onMoveTask: (id: string, status: TaskStatus) => void;
}

export const DashboardView: React.FC<ViewProps> = ({ tasks, members, onSelectTask }) => {
  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const avgCompletion = total
    ? Math.round(tasks.reduce((acc, t) => acc + computeTaskPercent(t), 0) / total)
    : 0;

  const byStatus: { label: string; key: TaskStatus; color: string }[] = [
    { label: 'Backlog', key: 'backlog', color: '#6E7166' },
    { label: 'In Progress', key: 'in_progress', color: '#C5B889' },
    { label: 'Review', key: 'review', color: '#8FA98A' },
    { label: 'Done', key: 'done', color: '#A9B58A' },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#EAE8DD]">Sprint Velocity & Overview</h1>
        <p className="text-xs text-[#A5A79D] mt-1">
          Real-time distribution across active boards, subtask completion, and engineering workload.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#141812] border border-[rgba(201,195,157,0.14)]">
          <div className="flex items-center justify-between text-xs text-[#A5A79D]">
            <span>Total Tickets</span>
            <Layers className="w-4 h-4 text-[#A9B58A]" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#EAE8DD]">{total}</div>
          <div className="mt-1 text-[11px] font-mono text-[#A9B58A]">Active sprint scope</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#141812] border border-[rgba(201,195,157,0.14)]">
          <div className="flex items-center justify-between text-xs text-[#A5A79D]">
            <span>In Progress</span>
            <Flame className="w-4 h-4 text-[#C5B889]" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#EAE8DD]">{inProgressCount}</div>
          <div className="mt-1 text-[11px] font-mono text-[#C5B889]">Currently being shipped</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#141812] border border-[rgba(201,195,157,0.14)]">
          <div className="flex items-center justify-between text-xs text-[#A5A79D]">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-[#A9B58A]" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#EAE8DD]">{doneCount}</div>
          <div className="mt-1 text-[11px] font-mono text-[#A9B58A]">
            {total ? Math.round((doneCount / total) * 100) : 0}% ticket closure
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#141812] border border-[#A9B58A]/30 flex items-center justify-between">
          <div>
            <div className="text-xs text-[#A5A79D]">Avg Subtask Progress</div>
            <div className="mt-2 text-3xl font-bold text-[#EAE8DD]">{avgCompletion}%</div>
            <div className="mt-1 text-[11px] font-mono text-[#A9B58A]">Across all checklists</div>
          </div>
          <RadialProgress percent={avgCompletion} size={56} strokeWidth={4} />
        </div>
      </div>

      {/* Stage Breakdown & Team Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-[#141812] border border-[rgba(201,195,157,0.14)] space-y-4">
          <h2 className="text-sm font-semibold text-[#EAE8DD]">Pipeline Stage Distribution</h2>
          <div className="space-y-3">
            {byStatus.map((stage) => {
              const count = tasks.filter((t) => t.status === stage.key).length;
              const pct = total ? Math.round((count / total) * 100) : 0;
              return (
                <div key={stage.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#EAE8DD]">{stage.label}</span>
                    <span className="font-mono text-[#A5A79D]">
                      {count} tickets ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0D0A] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: stage.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#141812] border border-[rgba(201,195,157,0.14)] space-y-4">
          <h2 className="text-sm font-semibold text-[#EAE8DD]">Recent High-Priority Focus</h2>
          <div className="space-y-2.5">
            {tasks
              .filter((t) => t.status !== 'done')
              .slice(0, 4)
              .map((t) => (
                <button
                  key={t.id}
                  onClick={() => onSelectTask(t)}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-[#0B0D0A] hover:bg-[#191D16] border border-[rgba(201,195,157,0.1)] text-left transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <div className="text-xs font-semibold text-[#EAE8DD] truncate">{t.title}</div>
                    <div className="text-[11px] text-[#A5A79D] mt-0.5">
                      Priority: <span className="text-[#C5B889]">{t.priority}</span> · Due {t.dueDate}
                    </div>
                  </div>
                  <RadialProgress percent={computeTaskPercent(t)} size={38} strokeWidth={3} />
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const MyTasksView: React.FC<ViewProps> = ({ tasks, onSelectTask, onMoveTask }) => {
  const myTasks = tasks.filter((t) => t.assigneeIds.includes('dm'));

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[#EAE8DD]">My Tasks (Divesh More)</h1>
        <p className="text-xs text-[#A5A79D] mt-1">
          Personal triage queue with instant status progression.
        </p>
      </div>

      <div className="rounded-2xl bg-[#141812] border border-[rgba(201,195,157,0.14)] overflow-hidden">
        <div className="divide-y divide-[rgba(201,195,157,0.08)]">
          {myTasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-[#191D16] transition-colors"
            >
              <button
                onClick={() => onSelectTask(task)}
                className="flex-1 min-w-[240px] text-left"
              >
                <div className="text-sm font-semibold text-[#EAE8DD]">{task.title}</div>
                <div className="text-xs text-[#A5A79D] mt-0.5">{task.description}</div>
                <div className="flex items-center gap-2 mt-2 text-[11px] font-mono text-[#C5B889]">
                  <span>Due {task.dueDate}</span>
                  <span>·</span>
                  <span>{task.priority}</span>
                </div>
              </button>

              <div className="flex items-center gap-4">
                <select
                  value={task.status}
                  onChange={(e) => onMoveTask(task.id, e.target.value as TaskStatus)}
                  className="bg-[#0B0D0A] border border-[rgba(201,195,157,0.18)] rounded-lg px-2.5 py-1.5 text-xs text-[#EAE8DD] outline-none"
                >
                  <option value="backlog">Backlog</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
                <RadialProgress percent={computeTaskPercent(task)} size={40} strokeWidth={3} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const CalendarView: React.FC<ViewProps> = ({ tasks, onSelectTask }) => {
  const sorted = [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[#EAE8DD] flex items-center gap-2">
          <CalIcon className="w-5 h-5 text-[#A9B58A]" />
          <span>Release & Milestone Schedule</span>
        </h1>
        <p className="text-xs text-[#A5A79D] mt-1">
          Chronological schedule of sprint deliverables across all statuses.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelectTask(t)}
            className="text-left p-4 rounded-2xl bg-[#141812] hover:bg-[#191D16] border border-[rgba(201,195,157,0.14)] space-y-3 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="inline-flex items-center gap-1.5 text-[#C5B889]">
                <Clock className="w-3.5 h-3.5" />
                {t.dueDate}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#0B0D0A] text-[#A9B58A] border border-[rgba(201,195,157,0.12)]">
                {t.status.replace('_', ' ')}
              </span>
            </div>
            <div>
              <div className="text-sm font-semibold text-[#EAE8DD]">{t.title}</div>
              <p className="text-xs text-[#A5A79D] mt-1 line-clamp-2">{t.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const TeamView: React.FC<{ members: Member[]; tasks: TaskItem[] }> = ({
  members,
  tasks,
}) => {
  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[#EAE8DD]">Engineering Team</h1>
        <p className="text-xs text-[#A5A79D] mt-1">
          Active contributors, assignment load, and availability status.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {members.map((m) => {
          const assigned = tasks.filter((t) => t.assigneeIds.includes(m.id));
          const completed = assigned.filter((t) => t.status === 'done').length;
          return (
            <div
              key={m.id}
              className="p-5 rounded-2xl bg-[#141812] border border-[rgba(201,195,157,0.14)] space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-[#0B0D0A]"
                    style={{ backgroundColor: m.avatarColor }}
                  >
                    {m.initials}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#EAE8DD]">{m.name}</div>
                    <div className="text-xs text-[#A5A79D]">{m.role}</div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${
                    m.online
                      ? 'bg-[#A9B58A]/15 text-[#A9B58A]'
                      : 'bg-[#232820] text-[#6E7166]'
                  }`}
                >
                  {m.online ? 'Online' : 'Offline'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#A5A79D]">
                <Mail className="w-3.5 h-3.5 text-[#C5B889]" />
                <span>{m.email}</span>
              </div>

              <div className="pt-3 border-t border-[rgba(201,195,157,0.1)] flex items-center justify-between text-xs">
                <span className="text-[#A5A79D]">
                  Assigned: <strong className="text-[#EAE8DD]">{assigned.length}</strong>
                </span>
                <span className="text-[#A9B58A]">
                  Done: <strong>{completed}</strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
