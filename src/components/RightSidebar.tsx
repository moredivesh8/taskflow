import React from 'react';
import { Activity, Clock, Flag, CheckCircle2, ArrowRight, PlusCircle, Edit3 } from 'lucide-react';
import { ActivityItem, Member, TaskItem } from '../types';

interface RightSidebarProps {
  members: Member[];
  activities: ActivityItem[];
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  members,
  activities,
  tasks,
  onSelectTask,
}) => {
  const upcomingTasks = [...tasks]
    .filter((t) => t.status !== 'done')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  const getIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'completed':
        return <CheckCircle2 className="w-3.5 h-3.5 text-[#A9B58A]" />;
      case 'moved':
        return <ArrowRight className="w-3.5 h-3.5 text-[#C5B889]" />;
      case 'created':
        return <PlusCircle className="w-3.5 h-3.5 text-[#A9B58A]" />;
      default:
        return <Edit3 className="w-3.5 h-3.5 text-[#A5A79D]" />;
    }
  };

  const daysUntil = (dateStr: string) => {
    const diff = Math.ceil(
      (new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    if (diff < 0) return `${Math.abs(diff)}d overdue`;
    if (diff === 0) return 'Due today';
    if (diff === 1) return 'Tomorrow';
    return `In ${diff} days`;
  };

  return (
    <aside className="w-full xl:w-80 shrink-0 border-t xl:border-t-0 xl:border-l border-[rgba(201,195,157,0.12)] bg-[#0F120D] p-5 space-y-7">
      {/* Active Members */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#EAE8DD]">Active Members</h2>
          <span className="text-[11px] font-mono text-[#A9B58A]">
            {members.filter((m) => m.online).length} online
          </span>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center -space-x-2">
              {members.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  title={m.name}
                  className="w-8 h-8 rounded-full border-2 border-[#0F120D] flex items-center justify-center text-[11px] font-bold text-[#0B0D0A]"
                  style={{ backgroundColor: m.avatarColor }}
                >
                  {m.initials}
                </div>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#A9B58A] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#A9B58A] animate-pulse" />
              Active
            </span>
          </div>

          <div className="space-y-1.5 pt-1">
            {members.slice(0, 3).map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#141812] border border-[rgba(201,195,157,0.08)]"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-[#0B0D0A]"
                    style={{ backgroundColor: m.avatarColor }}
                  >
                    {m.initials}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#EAE8DD]">{m.name}</div>
                    <div className="text-[10px] text-[#6E7166]">{m.role}</div>
                  </div>
                </div>
                <span
                  className={`w-2 h-2 rounded-full ${
                    m.online ? 'bg-[#A9B58A]' : 'bg-[#6E7166]'
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Activity Feed */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#EAE8DD] flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-[#A9B58A]" />
            <span>Activity Feed</span>
          </h2>
        </div>

        <div className="space-y-3">
          {activities.slice(0, 5).map((act) => {
            const actor = members.find((m) => m.id === act.actorId);
            return (
              <div key={act.id} className="flex items-start gap-2.5 text-xs">
                <div className="mt-0.5 p-1.5 rounded-lg bg-[#191D16] border border-[rgba(201,195,157,0.12)] shrink-0">
                  {getIcon(act.type)}
                </div>
                <div className="min-w-0">
                  <p className="text-[#EAE8DD] leading-snug">
                    <span className="font-semibold text-[#C5B889]">
                      {actor?.name.split(' ')[0] || 'Member'}
                    </span>{' '}
                    <span className="text-[#A5A79D]">{act.action}</span>{' '}
                    <span className="font-medium text-[#EAE8DD]">{act.targetTitle}</span>
                  </p>
                  <span className="text-[11px] text-[#6E7166] font-mono">
                    {act.timestamp}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Upcoming Deadlines */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#EAE8DD] flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#C5B889]" />
            <span>Upcoming Deadlines</span>
          </h2>
        </div>

        <div className="space-y-2.5">
          {upcomingTasks.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelectTask(t)}
              className="w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl bg-[#141812] hover:bg-[#191D16] border border-[rgba(201,195,157,0.1)] transition-colors"
            >
              <Flag className="w-3.5 h-3.5 text-[#C5B889] mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-[#EAE8DD] truncate">{t.title}</div>
                <div className="flex items-center justify-between mt-1 text-[11px] font-mono text-[#6E7166]">
                  <span>{t.dueDate}</span>
                  <span className="text-[#A9B58A]">{daysUntil(t.dueDate)}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
};
