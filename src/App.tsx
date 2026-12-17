import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Settings,
  Bell,
  Download,
  Upload,
  RotateCcw,
  Keyboard,
  SlidersHorizontal,
  KeyRound,
} from 'lucide-react';
import {
  INITIAL_ACTIVITY,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  MEMBERS,
} from './data/initialData';
import { ActivityItem, NavTab, ProjectBoard, TaskItem, TaskStatus } from './types';
import { TaskCard } from './components/TaskCard';
import { TaskModal } from './components/TaskModal';
import { RightSidebar } from './components/RightSidebar';
import {
  CalendarView,
  DashboardView,
  MyTasksView,
  TeamView,
} from './components/SecondaryViews';

const STORAGE_KEY = 'taskflow_obsidian_v14';
const LIVE_STORAGE_KEY = 'taskflow_live_workspace_v1';
const SETTINGS_KEY = 'taskflow_google_ai_v1';

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: 'backlog', title: 'Backlog' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'review', title: 'Review' },
  { id: 'done', title: 'Done' },
];

export default function App() {
  const [dataMode, setDataMode] = useState<'demo' | 'live'>('demo');
  const [projects] = useState<ProjectBoard[]>(INITIAL_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(INITIAL_PROJECTS[0].id);
  const [activeTab, setActiveTab] = useState<NavTab>('Projects');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const [demoTasks, setDemoTasks] = useState<TaskItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.tasks) && parsed.tasks.length > 0) return parsed.tasks;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_TASKS;
  });

  const [liveTasks, setLiveTasks] = useState<TaskItem[]>(() => {
    try {
      const saved = localStorage.getItem(LIVE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.tasks)) return parsed.tasks;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [demoActivities, setDemoActivities] = useState<ActivityItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.activities)) return parsed.activities;
      }
    } catch {
      // ignore
    }
    return INITIAL_ACTIVITY;
  });

  const [liveActivities, setLiveActivities] = useState<ActivityItem[]>(() => {
    try {
      const saved = localStorage.getItem(LIVE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.activities)) return parsed.activities;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [googleApiKey, setGoogleApiKey] = useState(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY) || '';
      if (raw.startsWith('{')) return JSON.parse(raw).googleApiKey || '';
      return raw;
    } catch {
      return '';
    }
  });
  const [kaggleUrl, setKaggleUrl] = useState(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY) || '';
      if (raw.startsWith('{')) return JSON.parse(raw).kaggleUrl || '';
      return '';
    } catch {
      return '';
    }
  });
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  const tasks = dataMode === 'demo' ? demoTasks : liveTasks;
  const setTasks: React.Dispatch<React.SetStateAction<TaskItem[]>> = (updater) => {
    if (dataMode === 'demo') setDemoTasks(updater);
    else setLiveTasks(updater);
  };

  const activities = dataMode === 'demo' ? demoActivities : liveActivities;
  const setActivities: React.Dispatch<React.SetStateAction<ActivityItem[]>> = (updater) => {
    if (dataMode === 'demo') setDemoActivities(updater);
    else setLiveActivities(updater);
  };

  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [creatingColumn, setCreatingColumn] = useState<TaskStatus | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks: demoTasks, activities: demoActivities }));
    } catch {
      // ignore
    }
  }, [demoTasks, demoActivities]);

  useEffect(() => {
    try {
      localStorage.setItem(LIVE_STORAGE_KEY, JSON.stringify({ tasks: liveTasks, activities: liveActivities }));
    } catch {
      // ignore
    }
  }, [liveTasks, liveActivities]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ googleApiKey, kaggleUrl }));
    } catch {
      // ignore
    }
  }, [googleApiKey, kaggleUrl]);

  // Keyboard shortcuts: N = new task, / = focus search, 1-5 = switch tabs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const inInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT';
      if (inInput) return;

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setCreatingColumn('backlog');
      } else if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '?') {
        setShowShortcuts((v) => !v);
      } else if (e.key >= '1' && e.key <= '5') {
        const tabs: NavTab[] = ['Dashboard', 'Projects', 'My Tasks', 'Calendar', 'Team'];
        setActiveTab(tabs[Number(e.key) - 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const logActivity = (
    action: string,
    targetTitle: string,
    type: ActivityItem['type']
  ) => {
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        actorId: 'dm',
        action,
        targetTitle,
        timestamp: 'Just now',
        type,
      },
      ...prev.slice(0, 14),
    ]);
  };

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];

  const projectTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.projectId !== activeProjectId) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [tasks, activeProjectId, priorityFilter, searchQuery]);

  const handleMoveTask = (taskId: string, nextStatus: TaskStatus) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target || target.status === nextStatus) return;

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              updatedAt: 'just now',
              subtasks:
                nextStatus === 'done'
                  ? t.subtasks.map((s) => ({ ...s, completed: true }))
                  : t.subtasks,
            }
          : t
      )
    );

    const colName = COLUMNS.find((c) => c.id === nextStatus)?.title || nextStatus;
    logActivity(
      nextStatus === 'done' ? 'completed' : `moved to ${colName}`,
      target.title,
      nextStatus === 'done' ? 'completed' : 'moved'
    );
  };

  const handleSaveTask = (saved: TaskItem) => {
    const exists = tasks.some((t) => t.id === saved.id);
    if (exists) {
      setTasks((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
      logActivity('updated', saved.title, 'updated');
    } else {
      setTasks((prev) => [saved, ...prev]);
      logActivity('created ticket', saved.title, 'created');
    }
    setSelectedTask(null);
    setCreatingColumn(null);
  };

  const handleDuplicateTask = (taskId: string) => {
    const source = tasks.find((t) => t.id === taskId);
    if (!source) return;
    const copy: TaskItem = {
      ...source,
      id: `tf-${Date.now()}`,
      title: `${source.title} (Copy)`,
      highlighted: false,
      updatedAt: 'just now',
    };
    setTasks((prev) => [copy, ...prev]);
    logActivity('duplicated', copy.title, 'created');
  };

  const handleDeleteTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setSelectedTask(null);
    if (target) logActivity('archived', target.title, 'updated');
  };

  const handleExportJSON = () => {
    const payload = JSON.stringify({ projects, tasks, exportedAt: new Date().toISOString() }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-${activeProjectId}-manifest.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.tasks)) {
          setTasks(parsed.tasks);
          logActivity('imported manifest', file.name, 'updated');
        }
      } catch {
        alert('Invalid TaskFlow JSON manifest.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    if (dataMode === 'demo') {
      setDemoTasks(INITIAL_TASKS);
      setDemoActivities(INITIAL_ACTIVITY);
      localStorage.removeItem(STORAGE_KEY);
    } else {
      setLiveTasks([]);
      setLiveActivities([]);
      localStorage.removeItem(LIVE_STORAGE_KEY);
    }
  };

  const tabs: NavTab[] = ['Dashboard', 'Projects', 'My Tasks', 'Calendar', 'Team'];

  return (
    <div className="min-h-screen bg-[#0B0D0A] text-[#EAE8DD] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[#0F120D]/95 backdrop-blur-md border-b border-[rgba(201,195,157,0.12)] flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          {/* Geometric TF Monogram + Wordmark */}
          <div className="flex items-center gap-2.5">
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path
                d="M4 6H18M11 6V22M17 12H24M17 12V22M17 17H22"
                stroke="#A9B58A"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-lg font-semibold tracking-tight text-[#EAE8DD]">
              TaskFlow
            </span>
          </div>

          {/* Primary Nav Tabs */}
          <nav className="hidden md:flex items-center gap-6">
            {tabs.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`relative py-5 text-sm font-medium transition-colors ${
                    active ? 'text-[#EAE8DD]' : 'text-[#A5A79D] hover:text-[#EAE8DD]'
                  }`}
                >
                  {tab}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#A9B58A] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Demo Data vs Live App Toggle */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#141812] border border-[rgba(201,195,157,0.16)]">
            <button
              onClick={() => setDataMode('demo')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                dataMode === 'demo'
                  ? 'bg-[#232820] text-[#C5B889]'
                  : 'text-[#A5A79D] hover:text-[#EAE8DD]'
              }`}
            >
              Demo Data
            </button>
            <button
              onClick={() => setDataMode('live')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                dataMode === 'live'
                  ? 'bg-[#A9B58A] text-[#0B0D0A]'
                  : 'text-[#A5A79D] hover:text-[#EAE8DD]'
              }`}
            >
              Live App
            </button>
          </div>

          <button
            onClick={() => setShowGoogleModal(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#141812] hover:bg-[#191D16] border border-[rgba(201,195,157,0.16)] text-xs text-[#A9B58A]"
            title="Configure Google Gemini API for AI subtask breakdown"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{googleApiKey.trim() ? 'Gemini Ready' : 'Google API'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141812] border border-[rgba(201,195,157,0.14)]">
            <Search className="w-3.5 h-3.5 text-[#6E7166]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tickets ( / )"
              className="bg-transparent text-xs text-[#EAE8DD] placeholder:text-[#6E7166] outline-none w-36 lg:w-48"
            />
          </div>

          <button
            onClick={() => setCreatingColumn('backlog')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#191D16] hover:bg-[#232820] border border-[rgba(201,195,157,0.2)] text-xs font-medium text-[#EAE8DD] transition-colors"
            title="New Task (N)"
          >
            <Plus className="w-4 h-4 text-[#A9B58A]" />
            <span className="hidden sm:inline">New Task</span>
          </button>

          <button
            onClick={() => setShowShortcuts((v) => !v)}
            className="p-2 rounded-xl text-[#A5A79D] hover:text-[#EAE8DD] hover:bg-[#191D16]"
            title="Keyboard shortcuts (?)"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            onClick={handleExportJSON}
            className="p-2 rounded-xl text-[#A5A79D] hover:text-[#EAE8DD] hover:bg-[#191D16]"
            title="Export JSON manifest"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 rounded-xl text-[#A5A79D] hover:text-[#EAE8DD] hover:bg-[#191D16]"
            title="Import JSON manifest"
          >
            <Upload className="w-4 h-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportJSON}
            className="hidden"
          />

          <button
            onClick={handleResetDemo}
            className="p-2 rounded-xl text-[#A5A79D] hover:text-[#EAE8DD] hover:bg-[#191D16]"
            title="Reset demo workspace"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="relative p-2 rounded-xl text-[#A5A79D] hover:text-[#EAE8DD] hover:bg-[#191D16] cursor-pointer">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C5B889]" />
          </div>

          <div
            title="Divesh More"
            className="w-8 h-8 rounded-full bg-[#A9B58A] text-[#0B0D0A] flex items-center justify-center text-xs font-bold"
          >
            DM
          </div>
        </div>
      </header>

      {/* Mobile Tab Strip */}
      <div className="flex md:hidden items-center gap-2 px-4 py-2 bg-[#0F120D] border-b border-[rgba(201,195,157,0.1)] overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
              activeTab === tab
                ? 'bg-[#191D16] text-[#A9B58A] border border-[#A9B58A]/30'
                : 'text-[#A5A79D]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Main Content + Right Sidebar */}
      <div className="flex-1 flex flex-col xl:flex-row min-h-0">
        <main className="flex-1 min-w-0 overflow-x-auto">
          {activeTab === 'Projects' && (
            <div className="p-5 sm:p-6 space-y-5">
              {/* Project Sub-Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-mono uppercase tracking-widest text-[#A5A79D]">
                    PROJECT:
                  </span>
                  <select
                    value={activeProjectId}
                    onChange={(e) => setActiveProjectId(e.target.value)}
                    className="bg-[#141812] border border-[rgba(201,195,157,0.2)] rounded-xl px-3 py-1.5 text-base font-semibold text-[#EAE8DD] outline-none cursor-pointer"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <span className="hidden sm:inline text-xs text-[#6E7166]">
                    {activeProject.description}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#A5A79D]" />
                  {(['All', 'Urgent', 'High', 'Medium', 'Low'] as const).map((prio) => (
                    <button
                      key={prio}
                      onClick={() => setPriorityFilter(prio)}
                      className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
                        priorityFilter === prio
                          ? 'bg-[#191D16] text-[#C5B889] border border-[rgba(201,195,157,0.25)]'
                          : 'text-[#A5A79D] hover:text-[#EAE8DD]'
                      }`}
                    >
                      {prio}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4-Column Kanban Board */}
              <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4 items-start">
                {COLUMNS.map((col) => {
                  const colTasks = projectTasks.filter((t) => t.status === col.id);
                  const isOver = dragOverColumn === col.id;

                  return (
                    <div
                      key={col.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverColumn(col.id);
                      }}
                      onDragLeave={() => setDragOverColumn(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        const taskId = e.dataTransfer.getData('text/plain');
                        if (taskId) handleMoveTask(taskId, col.id);
                        setDragOverColumn(null);
                      }}
                      className={`rounded-2xl p-2.5 transition-colors min-h-[340px] ${
                        isOver
                          ? 'bg-[#191D16]/80 ring-1 ring-[#A9B58A]/50'
                          : 'bg-[#0E110C]/60'
                      }`}
                    >
                      {/* Column Header Pill */}
                      <div className="flex items-center justify-between px-3.5 py-2.5 mb-3 rounded-xl bg-[#151913] border border-[rgba(201,195,157,0.14)]">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#EAE8DD]">
                            {col.title}
                          </span>
                          <span className="text-xs font-mono text-[#A5A79D]">
                            ({colTasks.length})
                          </span>
                        </div>
                        <button
                          onClick={() => setCreatingColumn(col.id)}
                          className="p-1 rounded-lg text-[#C5B889] hover:bg-[#232820] transition-colors"
                          title={`Add ticket to ${col.title}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Cards */}
                      <div className="space-y-3">
                        {colTasks.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            members={MEMBERS}
                            onSelect={(t) => setSelectedTask(t)}
                            onMove={handleMoveTask}
                            onDuplicate={handleDuplicateTask}
                            onDelete={handleDeleteTask}
                            onDragStart={(e, id) => {
                              e.dataTransfer.setData('text/plain', id);
                            }}
                          />
                        ))}

                        {colTasks.length === 0 && (
                          <button
                            onClick={() => setCreatingColumn(col.id)}
                            className="w-full py-8 rounded-2xl border border-dashed border-[rgba(201,195,157,0.14)] text-xs text-[#6E7166] hover:text-[#A9B58A] hover:border-[#A9B58A]/40 transition-colors"
                          >
                            + Drop card here or click to add
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'Dashboard' && (
            <DashboardView
              tasks={tasks.filter((t) => t.projectId === activeProjectId)}
              members={MEMBERS}
              onSelectTask={(t) => setSelectedTask(t)}
              onMoveTask={handleMoveTask}
            />
          )}

          {activeTab === 'My Tasks' && (
            <MyTasksView
              tasks={tasks}
              members={MEMBERS}
              onSelectTask={(t) => setSelectedTask(t)}
              onMoveTask={handleMoveTask}
            />
          )}

          {activeTab === 'Calendar' && (
            <CalendarView
              tasks={tasks}
              members={MEMBERS}
              onSelectTask={(t) => setSelectedTask(t)}
              onMoveTask={handleMoveTask}
            />
          )}

          {activeTab === 'Team' && <TeamView members={MEMBERS} tasks={tasks} />}
        </main>

        <RightSidebar
          members={MEMBERS}
          activities={activities}
          tasks={tasks.filter((t) => t.projectId === activeProjectId)}
          onSelectTask={(t) => setSelectedTask(t)}
        />
      </div>

      {/* Shortcuts Cheat Sheet */}
      {showShortcuts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowShortcuts(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#12150F] border border-[rgba(201,195,157,0.22)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#EAE8DD]">Keyboard Shortcuts</h3>
              <Settings className="w-4 h-4 text-[#A9B58A]" />
            </div>
            <div className="space-y-2 text-xs">
              {[
                ['N', 'Create new ticket'],
                ['/', 'Focus search bar'],
                ['1 – 5', 'Switch navigation tabs'],
                ['?', 'Toggle this shortcuts guide'],
                ['Esc', 'Close open modal'],
              ].map(([key, label]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-[#A5A79D]">{label}</span>
                  <kbd className="px-2 py-0.5 rounded bg-[#191D16] border border-[rgba(201,195,157,0.2)] font-mono text-[#C5B889]">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Google API & Kaggle GPU Settings Modal */}
      {showGoogleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowGoogleModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#12150F] border border-[rgba(201,195,157,0.22)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-[#EAE8DD]">
              AI Subtask Breakdown (Google Gemini / Kaggle GPU)
            </h3>
            <div className="space-y-2">
              <label className="block text-xs text-[#A5A79D]">
                Google Gemini API Key (Optional)
              </label>
              <input
                type="password"
                value={googleApiKey}
                onChange={(e) => setGoogleApiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full bg-[#0B0D0A] border border-[rgba(201,195,157,0.18)] rounded-xl px-3.5 py-2 text-xs font-mono text-[#EAE8DD] outline-none"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs text-[#A5A79D]">
                  Kaggle GPU Planner URL (Optional)
                </label>
                <a
                  href="/kaggle/taskflow_ai_planner_kaggle.ipynb"
                  download="taskflow_ai_planner_kaggle.ipynb"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A9B58A] hover:underline"
                >
                  <Download className="w-3 h-3" /> Download .ipynb
                </a>
              </div>
              <input
                type="url"
                value={kaggleUrl}
                onChange={(e) => setKaggleUrl(e.target.value)}
                placeholder="https://xxxx.trycloudflare.com"
                className="w-full bg-[#0B0D0A] border border-[rgba(201,195,157,0.18)] rounded-xl px-3.5 py-2 text-xs font-mono text-[#EAE8DD] outline-none"
              />
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#A5A79D] bg-[#0B0D0A] p-3 rounded-xl border border-[rgba(201,195,157,0.12)]">
                <li>Download <code className="text-[#C5B889]">taskflow_ai_planner_kaggle.ipynb</code> above.</li>
                <li>Import on <strong className="text-[#EAE8DD]">kaggle.com</strong> → Settings → <strong className="text-[#EAE8DD]">GPU T4 x2</strong> + <strong className="text-[#EAE8DD]">Internet</strong>.</li>
                <li>Click <strong className="text-[#EAE8DD]">Run All</strong> and paste the <code className="text-[#A9B58A]">trycloudflare.com</code> URL above.</li>
              </ol>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setShowGoogleModal(false)}
                className="px-4 py-2 rounded-xl bg-[#A9B58A] text-xs font-semibold text-[#0B0D0A]"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Detail / Create Modal */}
      {(selectedTask || creatingColumn) && (
        <TaskModal
          task={selectedTask}
          members={MEMBERS}
          isNew={Boolean(creatingColumn)}
          defaultStatus={creatingColumn || 'backlog'}
          projectId={activeProjectId}
          googleApiKey={googleApiKey}
          kaggleUrl={kaggleUrl}
          onClose={() => {
            setSelectedTask(null);
            setCreatingColumn(null);
          }}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
        />
      )}
    </div>
  );
}
