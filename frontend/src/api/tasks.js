import { api } from '../lib/api'
import { queryClient } from '../lib/queryClient'

export const taskKeys = {
  all: ['tasks'],
  project: (projectId) => ['tasks', 'project', projectId],
  filteredProject: (projectId, filters) => ['tasks', 'project', projectId, filters],
  mine: ['tasks', 'mine'],
  filteredMine: (filters) => ['tasks', 'mine', filters],
  managed: ['tasks', 'managed'],
  filteredManaged: (filters) => ['tasks', 'managed', filters],
  detail: (id) => ['tasks', 'detail', id],
  events: (id) => ['tasks', 'events', id],
}

export const tasksApi = {
  listByProject: (projectId, filters = {}) =>
    api.get(`/projects/${projectId}/tasks`, { params: filters }).then((res) => res.data),
  listMine: (filters = {}) =>
    api.get('/tasks/my-tasks', { params: filters }).then((res) => res.data),
  listManaged: (filters = {}) =>
    api.get('/tasks/managed', { params: filters }).then((res) => res.data),
  create: (projectId, data) =>
    api.post(`/projects/${projectId}/tasks`, data).then((res) => res.data),
  update: (taskId, data) => api.put(`/tasks/${taskId}`, data).then((res) => res.data),
  move: (taskId, boardColumnId) =>
    api.patch(`/tasks/${taskId}/move`, { board_column_id: boardColumnId }).then((res) => res.data),
  remove: (taskId) => api.delete(`/tasks/${taskId}`).then((res) => res.data),
  get: (taskId) => api.get(`/tasks/${taskId}`).then((res) => res.data),
  events: (taskId) => api.get(`/tasks/${taskId}/events`).then((res) => res.data),
  addComment: (taskId, body) => api.post(`/tasks/${taskId}/comments`, { body }).then((res) => res.data),
  updateComment: (eventId, body) => api.put(`/task-events/${eventId}`, { body }).then((res) => res.data),
  deleteComment: (eventId) => api.delete(`/task-events/${eventId}`).then((res) => res.data),
}

// Task changes also change the dashboard numbers
export function invalidateTaskData() {
  queryClient.invalidateQueries({ queryKey: taskKeys.all })
  queryClient.invalidateQueries({ queryKey: ['dashboard'] })
}