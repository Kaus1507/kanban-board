import { createContext, useContext, useReducer, useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

const TaskContext = createContext();

const STORAGE_KEY = 'kanban-tasks';
const API_BASE = '/api/tasks';

const COLUMNS = ['To Do', 'In Progress', 'Done'];

const defaultTasks = [
  {
    id: uuidv4(),
    title: 'Design landing page',
    description: 'Create wireframes and mockups for the new landing page',
    status: 'To Do',
    priority: 'high',
    tags: ['design', 'UI'],
    deadline: '',
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
    title: 'Set up project repo',
    description: 'Initialize Git repository and set up CI/CD pipeline',
    status: 'In Progress',
    priority: 'medium',
    tags: ['devops'],
    deadline: '',
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
    title: 'Write README',
    description: 'Add project documentation and contribution guidelines',
    status: 'Done',
    priority: 'low',
    tags: ['docs'],
    deadline: '',
    createdAt: new Date().toISOString(),
  },
];

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load tasks from localStorage:', e);
  }
  return defaultTasks;
}

function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (e) {
    console.error('Failed to save tasks to localStorage:', e);
  }
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API request failed (${response.status})`);
  }

  return response.json();
}

// Reducer for task actions
function taskReducer(state, action) {
  switch (action.type) {
    case 'SET_TASKS': {
      return action.payload;
    }

    case 'ADD_TASK': {
      return [...state, action.payload];
    }

    case 'UPDATE_TASK': {
      return state.map((task) =>
        task.id === action.payload.id
          ? { ...task, ...action.payload.updates }
          : task
      );
    }

    case 'DELETE_TASK': {
      return state.filter((task) => task.id !== action.payload.id);
    }

    case 'MOVE_TASK': {
      return state.map((task) =>
        task.id === action.payload.id
          ? { ...task, status: action.payload.status }
          : task
      );
    }

    case 'REORDER_TASKS': {
      return action.payload;
    }

    default:
      return state;
  }
}

export function TaskProvider({ children }) {
  const [tasks, dispatch] = useReducer(taskReducer, null, loadTasks);
  const [syncStatus, setSyncStatus] = useState('syncing');

  // Persist to localStorage on every change
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  // Hydrate from backend API on mount
  useEffect(() => {
    let active = true;

    apiRequest(API_BASE)
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.tasks)) {
          dispatch({ type: 'SET_TASKS', payload: data.tasks });
        }
        setSyncStatus('synced');
      })
      .catch((err) => {
        console.warn('Backend unavailable, using localStorage cache:', err);
        if (active) setSyncStatus('offline');
      });

    return () => {
      active = false;
    };
  }, []);

  const syncWithServer = (promise) => {
    setSyncStatus('syncing');
    promise
      .then(() => setSyncStatus('synced'))
      .catch((err) => {
        console.warn('Failed to sync with backend API:', err);
        setSyncStatus('offline');
      });
  };

  const addTask = (taskData) => {
    const newTask = {
      id: uuidv4(),
      title: taskData.title,
      description: taskData.description || '',
      status: taskData.status || 'To Do',
      priority: taskData.priority || 'medium',
      tags: taskData.tags || [],
      deadline: taskData.deadline || '',
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_TASK', payload: newTask });
    syncWithServer(
      apiRequest(API_BASE, {
        method: 'POST',
        body: JSON.stringify(newTask),
      })
    );
  };

  const updateTask = (id, updates) => {
    dispatch({ type: 'UPDATE_TASK', payload: { id, updates } });
    syncWithServer(
      apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      })
    );
  };

  const deleteTask = (id) => {
    dispatch({ type: 'DELETE_TASK', payload: { id } });
    syncWithServer(
      apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    );
  };

  const moveTask = (id, status, { persist = true } = {}) => {
    dispatch({ type: 'MOVE_TASK', payload: { id, status } });
    if (persist) {
      syncWithServer(
        apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify({ status }),
        })
      );
    }
  };

  const reorderTasks = (newTasks) => {
    dispatch({ type: 'REORDER_TASKS', payload: newTasks });
    syncWithServer(
      apiRequest(`${API_BASE}/reorder`, {
        method: 'PUT',
        body: JSON.stringify({ tasks: newTasks }),
      })
    );
  };

  const getTasksByStatus = (status) => {
    return tasks.filter((task) => task.status === status);
  };

  return (
    <TaskContext.Provider
      value={{
        tasks,
        columns: COLUMNS,
        syncStatus,
        addTask,
        updateTask,
        deleteTask,
        moveTask,
        reorderTasks,
        getTasksByStatus,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTasks() {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return context;
}

export { COLUMNS };
