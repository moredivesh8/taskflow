export type TaskStatus = 'backlog' | 'in_progress' | 'review' | 'done';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type NavTab = 'Dashboard' | 'Projects' | 'My Tasks' | 'Calendar' | 'Team';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface CommentItem {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export interface Member {
  id: string;
  name: string;
  initials: string;
  role: string;
  email: string;
  avatarColor: string;
  online: boolean;
}

export interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  statusLabel: string;
  tags: string[];
  assigneeIds: string[];
  subtasks: Subtask[];
  dueDate: string;
  highlighted?: boolean;
  comments: CommentItem[];
  updatedAt: string;
}

export interface ProjectBoard {
  id: string;
  name: string;
  version: string;
  description: string;
}

export interface ActivityItem {
  id: string;
  actorId: string;
  action: string;
  targetTitle: string;
  timestamp: string;
  type: 'moved' | 'completed' | 'created' | 'updated';
}
