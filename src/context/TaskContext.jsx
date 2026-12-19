import { createContext, useContext, useReducer, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

const TaskContext = createContext();

const STORAGE_KEY = 'kanban-tasks';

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

// Reducer for task actions
function taskReducer(state, action) {
  switch (action.type) {
    case 'ADD_TASK': {
      const newTask = {
        id: uuidv4(),
        title: action.payload.title,
        description: action.payload.description || '',
        status: action.payload.status || 'To Do',
        priority: action.payload.priority || 'medium',
        tags: action.payload.tags || [],
        deadline: action.payload.deadline || '',
        createdAt: new Date().toISOString(),
      };
      return [...state, newTask];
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

  // Persist to localStorage on every change
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const addTask = (taskData) => {
    dispatch({ type: 'ADD_TASK', payload: taskData });
  };

  const updateTask = (id, updates) => {
    dispatch({ type: 'UPDATE_TASK', payload: { id, updates } });
  };

  const deleteTask = (id) => {
    dispatch({ type: 'DELETE_TASK', payload: { id } });
  };

  const moveTask = (id, status) => {
    dispatch({ type: 'MOVE_TASK', payload: { id, status } });
  };

  const reorderTasks = (newTasks) => {
    dispatch({ type: 'REORDER_TASKS', payload: newTasks });
  };

  const getTasksByStatus = (status) => {
    return tasks.filter((task) => task.status === status);
  };

  return (
    <TaskContext.Provider
      value={{
        tasks,
        columns: COLUMNS,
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
