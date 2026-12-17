import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  CheckSquare,
  Square,
  Trash2,
  Calendar,
  Tag,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { Member, TaskItem, TaskPriority, TaskStatus } from '../types';
import { computeTaskPercent } from './TaskCard';
import { RadialProgress } from './RadialProgress';

interface TaskModalProps {
  task: TaskItem | null;
  members: Member[];
  isNew?: boolean;
  defaultStatus?: TaskStatus;
  projectId: string;
  googleApiKey?: string;
  kaggleUrl?: string;
  onClose: () => void;
  onSave: (task: TaskItem) => void;
  onDelete?: (taskId: string) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  task,
  members,
  isNew = false,
  defaultStatus = 'backlog',
  projectId,
  googleApiKey,
  kaggleUrl,
  onClose,
  onSave,
  onDelete,
}) => {
  const [draft, setDraft] = useState<TaskItem>(() =>
    task
      ? { ...task, subtasks: [...task.subtasks], comments: [...task.comments], tags: [...task.tags], assigneeIds: [...task.assigneeIds] }
      : {
          id: `tf-${Date.now()}`,
          projectId,
          title: '',
          description: '',
          status: defaultStatus,
          priority: 'Medium',
          statusLabel: 'Status',
          tags: ['#UX', '#UI'],
          assigneeIds: ['dm'],
          subtasks: [
            { id: `s-${Date.now()}-1`, title: 'Define acceptance criteria', completed: false },
            { id: `s-${Date.now()}-2`, title: 'Implement & verify changes', completed: false },
          ],
          dueDate: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
          highlighted: false,
          comments: [],
          updatedAt: 'just now',
        }
  );

  const [newSubtask, setNewSubtask] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newComment, setNewComment] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);

  const generateAiSubtasks = async () => {
    if (!draft.title.trim() || aiGenerating) return;
    setAiGenerating(true);
    try {
      if (googleApiKey?.trim()) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            googleApiKey.trim()
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `Break down this software task into 4 concise subtasks. Return ONLY a JSON array of strings.\nTitle: ${draft.title}\nDescription: ${draft.description}`,
                    },
                  ],
                },
              ],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const items = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]');
          if (Array.isArray(items) && items.length > 0) {
            setDraft((prev) => ({
              ...prev,
              subtasks: [
                ...prev.subtasks,
                ...items.slice(0, 5).map((t: string, i: number) => ({
                  id: `ai-s-${Date.now()}-${i}`,
                  title: String(t),
                  completed: false,
                })),
              ],
            }));
            setAiGenerating(false);
            return;
          }
        }
      }
      if (kaggleUrl?.trim()) {
        const kRes = await fetch(`${kaggleUrl.replace(/\/$/, '')}/breakdown`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: draft.title, description: draft.description }),
        }).catch(() => null);
        if (kRes && kRes.ok) {
          const kData = await kRes.json();
          if (Array.isArray(kData.subtasks) && kData.subtasks.length > 0) {
            setDraft((prev) => ({
              ...prev,
              subtasks: [
                ...prev.subtasks,
                ...kData.subtasks.slice(0, 5).map((t: string, i: number) => ({
                  id: `ai-s-${Date.now()}-${i}`,
                  title: String(t),
                  completed: false,
                })),
              ],
            }));
            setAiGenerating(false);
            return;
          }
        }
      }
      // Built-in smart fallback breakdown
      const suggestions = [
        `Scope requirements for ${draft.title}`,
        `Implement core logic & edge cases`,
        `Verify responsive UI & unit tests`,
      ];
      setDraft((prev) => ({
        ...prev,
        subtasks: [
          ...prev.subtasks,
          ...suggestions.map((t, i) => ({
            id: `ai-s-${Date.now()}-${i}`,
            title: t,
            completed: false,
          })),
        ],
      }));
    } finally {
      setAiGenerating(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const percent = computeTaskPercent(draft);

  const toggleSubtask = (subId: string) => {
    setDraft((prev) => ({
      ...prev,
      updatedAt: 'just now',
      subtasks: prev.subtasks.map((s) =>
        s.id === subId ? { ...s, completed: !s.completed } : s
      ),
    }));
  };

  const addSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setDraft((prev) => ({
      ...prev,
      subtasks: [
        ...prev.subtasks,
        { id: `s-${Date.now()}`, title: trimmed, completed: false },
      ],
    }));
    setNewSubtask('');
  };

  const removeSubtask = (subId: string) => {
    setDraft((prev) => ({
      ...prev,
      subtasks: prev.subtasks.filter((s) => s.id !== subId),
    }));
  };

  const addTag = () => {
    const clean = newTag.trim();
    if (!clean) return;
    const formatted = clean.startsWith('#') ? clean : `#${clean}`;
    if (!draft.tags.includes(formatted)) {
      setDraft((prev) => ({ ...prev, tags: [...prev.tags, formatted] }));
    }
    setNewTag('');
  };

  const toggleAssignee = (memberId: string) => {
    setDraft((prev) => {
      const exists = prev.assigneeIds.includes(memberId);
      const next = exists
        ? prev.assigneeIds.filter((id) => id !== memberId)
        : [...prev.assigneeIds, memberId];
      return { ...prev, assigneeIds: next.length ? next : [memberId] };
    });
  };

  const addComment = () => {
    const text = newComment.trim();
    if (!text) return;
    setDraft((prev) => ({
      ...prev,
      comments: [
        ...prev.comments,
        { id: `c-${Date.now()}`, authorId: 'dm', text, createdAt: 'just now' },
      ],
    }));
    setNewComment('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    onSave({ ...draft, updatedAt: 'just now' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#12150F] border border-[rgba(201,195,157,0.22)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#12150F]/95 backdrop-blur-md border-b border-[rgba(201,195,157,0.12)]">
            <div className="flex items-center gap-3">
              <RadialProgress percent={percent} size={38} strokeWidth={3} />
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#A9B58A]">
                  {isNew ? 'Create New Ticket' : `Ticket · ${draft.id.toUpperCase()}`}
                </div>
                <div className="text-xs text-[#A5A79D]">
                  {draft.subtasks.filter((s) => s.completed).length} of {draft.subtasks.length} subtasks complete
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, highlighted: !prev.highlighted }))}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                  draft.highlighted
                    ? 'bg-[#C5B889]/15 border-[#C5B889]/60 text-[#DDD2A8]'
                    : 'bg-[#191D16] border-[rgba(201,195,157,0.14)] text-[#A5A79D] hover:text-[#EAE8DD]'
                }`}
                title="Highlight active focus ticket"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[#A5A79D] hover:text-[#EAE8DD] hover:bg-[#191D16]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Title & Description */}
            <div className="space-y-3">
              <input
                type="text"
                required
                placeholder="Task title (e.g., Implement OAuth token refresh)"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full bg-[#0B0D0A] border border-[rgba(201,195,157,0.16)] focus:border-[#A9B58A] rounded-xl px-4 py-2.5 text-base font-semibold text-[#EAE8DD] outline-none"
              />
              <textarea
                rows={2}
                placeholder="Brief engineering notes or acceptance summary..."
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full bg-[#0B0D0A] border border-[rgba(201,195,157,0.16)] focus:border-[#A9B58A] rounded-xl px-4 py-2.5 text-sm text-[#EAE8DD] outline-none resize-none"
              />
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase text-[#A5A79D] mb-1">
                  Column Status
                </label>
                <select
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as TaskStatus })}
                  className="w-full bg-[#0B0D0A] border border-[rgba(201,195,157,0.16)] rounded-xl px-3 py-2 text-xs text-[#EAE8DD] outline-none"
                >
                  <option value="backlog">Backlog</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-[#A5A79D] mb-1">
                  Priority
                </label>
                <select
                  value={draft.priority}
                  onChange={(e) => setDraft({ ...draft, priority: e.target.value as TaskPriority })}
                  className="w-full bg-[#0B0D0A] border border-[rgba(201,195,157,0.16)] rounded-xl px-3 py-2 text-xs text-[#EAE8DD] outline-none"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-[#A5A79D] mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Due Date
                  </span>
                </label>
                <input
                  type="date"
                  value={draft.dueDate}
                  onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
                  className="w-full bg-[#0B0D0A] border border-[rgba(201,195,157,0.16)] rounded-xl px-3 py-2 text-xs text-[#EAE8DD] outline-none"
                />
              </div>
            </div>

            {/* Assignees */}
            <div>
              <label className="block text-[11px] font-mono uppercase text-[#A5A79D] mb-2">
                Assignees
              </label>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => {
                  const selected = draft.assigneeIds.includes(m.id);
                  return (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => toggleAssignee(m.id)}
                      className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs border transition-colors ${
                        selected
                          ? 'bg-[#1F261B] border-[#A9B58A]/60 text-[#EAE8DD]'
                          : 'bg-[#0B0D0A] border-[rgba(201,195,157,0.14)] text-[#A5A79D] hover:text-[#EAE8DD]'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-[#0B0D0A]"
                        style={{ backgroundColor: m.avatarColor }}
                      >
                        {m.initials}
                      </span>
                      <span>{m.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-[11px] font-mono uppercase text-[#A5A79D] mb-2">
                <span className="inline-flex items-center gap-1">
                  <Tag className="w-3 h-3" /> Tags
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {draft.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#191D16] border border-[rgba(201,195,157,0.16)] text-xs font-mono text-[#C5B889]"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          tags: prev.tags.filter((t) => t !== tag),
                        }))
                      }
                      className="text-[#6E7166] hover:text-rose-300"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="+ tag"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    className="w-24 bg-[#0B0D0A] border border-[rgba(201,195,157,0.16)] rounded-lg px-2.5 py-1 text-xs text-[#EAE8DD] outline-none"
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="px-2 py-1 rounded-lg bg-[#191D16] text-xs text-[#A9B58A] hover:bg-[#232820]"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Subtask Checklist */}
            <div className="p-4 rounded-xl bg-[#0B0D0A] border border-[rgba(201,195,157,0.14)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[#A9B58A]">
                  Subtask Checklist ({percent}%)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={generateAiSubtasks}
                    disabled={aiGenerating || !draft.title.trim()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#191D16] hover:bg-[#232820] border border-[#A9B58A]/30 text-[11px] font-medium text-[#A9B58A] disabled:opacity-40"
                    title="Auto-generate subtasks via Google Gemini API"
                  >
                    <Sparkles className="w-3 h-3" />
                    {aiGenerating ? 'Thinking...' : googleApiKey?.trim() ? 'Gemini Breakdown' : 'Smart Breakdown'}
                  </button>
                  <div className="w-24 h-1.5 rounded-full bg-[#191D16] overflow-hidden">
                    <div
                      className="h-full bg-[#A9B58A] transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {draft.subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#141812] group"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubtask(sub.id)}
                      className="flex items-center gap-2.5 text-left flex-1"
                    >
                      {sub.completed ? (
                        <CheckSquare className="w-4 h-4 text-[#A9B58A] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#6E7166] shrink-0" />
                      )}
                      <span
                        className={`text-xs ${
                          sub.completed ? 'line-through text-[#6E7166]' : 'text-[#EAE8DD]'
                        }`}
                      >
                        {sub.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSubtask(sub.id)}
                      className="opacity-0 group-hover:opacity-100 text-[#6E7166] hover:text-rose-300 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Add a subtask..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSubtask();
                    }
                  }}
                  className="flex-1 bg-[#141812] border border-[rgba(201,195,157,0.14)] rounded-lg px-3 py-1.5 text-xs text-[#EAE8DD] outline-none"
                />
                <button
                  type="button"
                  onClick={addSubtask}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#191D16] hover:bg-[#232820] text-xs font-medium text-[#A9B58A] border border-[rgba(201,195,157,0.16)]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Activity Comments */}
            {!isNew && (
              <div className="space-y-2.5">
                <div className="text-xs font-mono uppercase tracking-wider text-[#A5A79D] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#A9B58A]" />
                  <span>Notes ({draft.comments.length})</span>
                </div>
                {draft.comments.map((c) => {
                  const author = members.find((m) => m.id === c.authorId);
                  return (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-[#0B0D0A] border border-[rgba(201,195,157,0.1)] text-xs"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[#C5B889]">
                          {author?.name || 'Team Member'}
                        </span>
                        <span className="text-[11px] text-[#6E7166]">{c.createdAt}</span>
                      </div>
                      <p className="text-[#EAE8DD]/90">{c.text}</p>
                    </div>
                  );
                })}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write an engineering note..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addComment();
                      }
                    }}
                    className="flex-1 bg-[#0B0D0A] border border-[rgba(201,195,157,0.14)] rounded-lg px-3 py-1.5 text-xs text-[#EAE8DD] outline-none"
                  />
                  <button
                    type="button"
                    onClick={addComment}
                    className="px-3 py-1.5 rounded-lg bg-[#191D16] text-xs text-[#EAE8DD] border border-[rgba(201,195,157,0.14)] hover:bg-[#232820]"
                  >
                    Post
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 flex items-center justify-between px-6 py-4 bg-[#12150F]/95 backdrop-blur-md border-t border-[rgba(201,195,157,0.12)]">
            <div>
              {!isNew && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(draft.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-rose-300 hover:bg-rose-500/10 border border-rose-500/20"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Ticket
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#A5A79D] hover:text-[#EAE8DD] bg-[#191D16]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#A9B58A] hover:bg-[#C4CEA8] text-[#0B0D0A] transition-colors"
              >
                {isNew ? 'Create Ticket' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
