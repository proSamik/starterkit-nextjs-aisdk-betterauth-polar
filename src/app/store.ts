import { create } from "zustand";
import { persist } from "zustand/middleware";
import { devtools } from "zustand/middleware";
import type { UIMessage } from "ai";
import { useState, useEffect } from "react";

/**
 * Chat thread interface for managing individual conversations
 */
export interface ChatThread {
  id: string;
  title?: string;
  createdAt: number;
  updatedAt: number;
  messages: UIMessage[];
  model?: string;
}

/**
 * User preferences interface
 */
export interface UserPreferences {
  theme: string;
  language: string;
  sidebarCollapsed: boolean;
  emailNotifications: boolean;
  marketingEmails: boolean;
}

/**
 * UI state interface for managing component states
 */
export interface UIState {
  isMobile: boolean;
  isLoading: boolean;
  modals: {
    settings: boolean;
    profile: boolean;
    subscription: boolean;
  };
  notifications: Array<{
    id: string;
    type: "success" | "error" | "warning" | "info";
    message: string;
    timestamp: number;
  }>;
}

/**
 * Main application state interface
 */
export interface AppState {
  // User data
  user: {
    id?: string;
    email?: string;
    name?: string;
    avatar?: string;
    subscription?: {
      status: "active" | "inactive" | "trial" | "canceled";
      plan: "monthly" | "yearly" | "lifetime";
      expiresAt?: string;
    };
  };

  // User preferences with defaults
  preferences: UserPreferences;

  // UI state
  ui: UIState;

  // Chat state
  chat: {
    threads: Record<string, ChatThread>;
    currentThreadId?: string;
  };

  // Actions
  setUser: (user: Partial<AppState["user"]>) => void;
  updatePreferences: (preferences: Partial<UserPreferences>) => void;
  toggleSidebar: () => void;
  setMobile: (isMobile: boolean) => void;
  setLoading: (isLoading: boolean) => void;
  toggleModal: (modal: keyof UIState["modals"]) => void;
  addNotification: (
    notification: Omit<UIState["notifications"][0], "id" | "timestamp">,
  ) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  resetState: () => void;

  // Chat actions
  createThread: (title?: string, model?: string) => Promise<ChatThread>;
  getThread: (threadId: string) => Promise<ChatThread | undefined>;
  updateThread: (
    threadId: string,
    updates: Partial<Omit<ChatThread, "id">>,
  ) => Promise<void>;
  deleteThread: (threadId: string) => Promise<void>;
  setCurrentThread: (threadId: string) => void;
  updateThreadMessages: (threadId: string, messages: UIMessage[]) => Promise<void>;
  getThreadMessages: (threadId: string) => Promise<UIMessage[]>;
  getAllThreads: () => Promise<ChatThread[]>;
  clearAllThreads: () => Promise<void>;
}

/**
 * Default preferences for new users
 */
const defaultPreferences: UserPreferences = {
  theme: "default",
  language: "en",
  sidebarCollapsed: false,
  emailNotifications: true,
  marketingEmails: false,
};

/**
 * Default UI state
 */
const defaultUIState: UIState = {
  isMobile: false,
  isLoading: false,
  modals: {
    settings: false,
    profile: false,
    subscription: false,
  },
  notifications: [],
};

/**
 * Main Zustand store with persistence for user preferences
 */
export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        user: {},
        preferences: defaultPreferences,
        ui: defaultUIState,
        chat: {
          threads: {},
          currentThreadId: undefined,
        },

        // Actions
        setUser: (userData) => {
          set(
            (state) => ({
              user: { ...state.user, ...userData },
            }),
            false,
            "setUser",
          );
        },

        updatePreferences: (newPreferences) => {
          set(
            (state) => ({
              preferences: { ...state.preferences, ...newPreferences },
            }),
            false,
            "updatePreferences",
          );
        },

        toggleSidebar: () => {
          set(
            (state) => ({
              preferences: {
                ...state.preferences,
                sidebarCollapsed: !state.preferences.sidebarCollapsed,
              },
            }),
            false,
            "toggleSidebar",
          );
        },

        setMobile: (isMobile) => {
          set(
            (state) => ({
              ui: { ...state.ui, isMobile },
            }),
            false,
            "setMobile",
          );
        },

        setLoading: (isLoading) => {
          set(
            (state) => ({
              ui: { ...state.ui, isLoading },
            }),
            false,
            "setLoading",
          );
        },

        toggleModal: (modal) => {
          set(
            (state) => ({
              ui: {
                ...state.ui,
                modals: {
                  ...state.ui.modals,
                  [modal]: !state.ui.modals[modal],
                },
              },
            }),
            false,
            `toggleModal:${modal}`,
          );
        },

        addNotification: (notification) => {
          const id = Math.random().toString(36).substring(2);
          const timestamp = Date.now();

          set(
            (state) => ({
              ui: {
                ...state.ui,
                notifications: [
                  ...state.ui.notifications,
                  { ...notification, id, timestamp },
                ],
              },
            }),
            false,
            "addNotification",
          );

          // Auto-remove notification after 5 seconds
          setTimeout(() => {
            get().removeNotification(id);
          }, 5000);
        },

        removeNotification: (id) => {
          set(
            (state) => ({
              ui: {
                ...state.ui,
                notifications: state.ui.notifications.filter(
                  (n) => n.id !== id,
                ),
              },
            }),
            false,
            "removeNotification",
          );
        },

        clearNotifications: () => {
          set(
            (state) => ({
              ui: {
                ...state.ui,
                notifications: [],
              },
            }),
            false,
            "clearNotifications",
          );
        },

        resetState: () => {
          set(
            {
              user: {},
              preferences: defaultPreferences,
              ui: defaultUIState,
              chat: {
                threads: {},
                currentThreadId: undefined,
              },
            },
            false,
            "resetState",
          );
        },

        // Chat actions
        createThread: async (title?: string, model?: string) => {
          const response = await fetch('/api/chat/threads', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, model }),
          });

          if (!response.ok) {
            throw new Error('Failed to create thread');
          }

          const thread = await response.json();
          set(
            (state) => ({
              chat: {
                ...state.chat,
                threads: {
                  ...state.chat.threads,
                  [thread.id]: thread,
                },
                currentThreadId: thread.id,
              },
            }),
            false,
            'createThread',
          );
          return thread;
        },

        getThread: async (threadId: string) => {
          // First check the local store
          const localThread = get().chat.threads[threadId];
          if (localThread) {
            return localThread;
          }

          // If not in local store, fetch from API
          const response = await fetch(`/api/chat/threads/${threadId}`);
          if (!response.ok) {
            if (response.status === 404) {
              return undefined;
            }
            throw new Error('Failed to fetch thread');
          }

          const thread = await response.json();
          // Update local store
          set(
            (state) => ({
              chat: {
                ...state.chat,
                threads: {
                  ...state.chat.threads,
                  [thread.id]: thread,
                },
              },
            }),
            false,
            'getThread',
          );
          return thread;
        },

        updateThread: async (threadId: string, updates: Partial<Omit<ChatThread, "id">>) => {
          const response = await fetch(`/api/chat/threads/${threadId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates),
          });

          if (!response.ok) {
            throw new Error('Failed to update thread');
          }

          const updatedThread = await response.json();
          set(
            (state) => ({
              chat: {
                ...state.chat,
                threads: {
                  ...state.chat.threads,
                  [threadId]: updatedThread,
                },
              },
            }),
            false,
            'updateThread',
          );
        },

        deleteThread: async (threadId: string) => {
          const response = await fetch(`/api/chat/threads/${threadId}`, {
            method: 'DELETE',
          });

          if (!response.ok) {
            throw new Error('Failed to delete thread');
          }

          set(
            (state) => ({
              chat: {
                ...state.chat,
                threads: Object.fromEntries(
                  Object.entries(state.chat.threads).filter(([id]) => id !== threadId)
                ),
                currentThreadId: state.chat.currentThreadId === threadId ? undefined : state.chat.currentThreadId,
              },
            }),
            false,
            'deleteThread',
          );
        },

        setCurrentThread: (threadId: string) => {
          set(
            (state) => ({
              chat: {
                ...state.chat,
                currentThreadId: threadId,
              },
            }),
            false,
            'setCurrentThread',
          );
        },

        updateThreadMessages: async (threadId: string, messages: UIMessage[]) => {
          const response = await fetch(`/api/chat/threads/${threadId}/messages`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages }),
          });

          if (!response.ok) {
            throw new Error('Failed to update thread messages');
          }

          set(
            (state) => ({
              chat: {
                ...state.chat,
                threads: {
                  ...state.chat.threads,
                  [threadId]: {
                    ...state.chat.threads[threadId],
                    messages,
                    updatedAt: Date.now(),
                  },
                },
              },
            }),
            false,
            'updateThreadMessages',
          );
        },

        getThreadMessages: async (threadId: string) => {
          // First check the local store
          const localThread = get().chat.threads[threadId];
          if (localThread?.messages) {
            return localThread.messages;
          }

          // If not in local store, fetch from API
          const response = await fetch(`/api/chat/threads/${threadId}/messages`);
          if (!response.ok) {
            throw new Error('Failed to fetch thread messages');
          }

          const { messages } = await response.json();
          // Update local store
          set(
            (state) => ({
              chat: {
                ...state.chat,
                threads: {
                  ...state.chat.threads,
                  [threadId]: {
                    ...state.chat.threads[threadId],
                    messages,
                  },
                },
              },
            }),
            false,
            'getThreadMessages',
          );
          return messages;
        },

        getAllThreads: async () => {
          const response = await fetch('/api/chat/threads');
          if (!response.ok) {
            throw new Error('Failed to fetch threads');
          }

          const threads = await response.json();
          set(
            (state) => ({
              chat: {
                ...state.chat,
                threads: threads.reduce((acc: Record<string, ChatThread>, thread: ChatThread) => {
                  acc[thread.id] = thread;
                  return acc;
                }, {}),
              },
            }),
            false,
            'getAllThreads',
          );
          return Object.values(threads);
        },

        clearAllThreads: async () => {
          const response = await fetch('/api/chat/threads', {
            method: 'DELETE',
          });

          if (!response.ok) {
            throw new Error('Failed to clear threads');
          }

          set(
            (state) => ({
              chat: {
                threads: {},
                currentThreadId: undefined,
              },
            }),
            false,
            'clearAllThreads',
          );
        },
      }),
      {
        name: "polar-saas-kit-store",
        // Persist user preferences and chat threads
        partialize: (state) => ({
          user: state.user,
          preferences: state.preferences,
          chat: {
            threads: state.chat.threads,
            currentThreadId: state.chat.currentThreadId,
          },
        }),
        // Version for migration support
        version: 2,
      },
    ),
    {
      name: "polar-saas-kit",
    },
  ),
);

/**
 * Selector hooks for specific state slices
 */

/**
 * Hook to get user data
 */
export const useUser = () => useAppStore((state) => state.user);

/**
 * Hook to get user preferences
 */
export const usePreferences = () => useAppStore((state) => state.preferences);

/**
 * Hook to get UI state
 */
export const useUIState = () => useAppStore((state) => state.ui);

/**
 * Hook to get sidebar state
 */
export const useSidebar = () => {
  const isCollapsed = useAppStore(
    (state) => state.preferences.sidebarCollapsed,
  );
  const toggle = useAppStore((state) => state.toggleSidebar);

  return { isCollapsed, toggle };
};

/**
 * Hook to get theme preference
 */
export const useThemePreference = () => {
  const theme = useAppStore((state) => state.preferences.theme);
  const updatePreferences = useAppStore((state) => state.updatePreferences);

  const setTheme = (theme: string) => updatePreferences({ theme });

  return { theme, setTheme };
};

/**
 * Hook to get notifications
 */
export const useNotifications = () => {
  const notifications = useAppStore((state) => state.ui.notifications);
  const add = useAppStore((state) => state.addNotification);
  const remove = useAppStore((state) => state.removeNotification);
  const clear = useAppStore((state) => state.clearNotifications);

  return { notifications, add, remove, clear };
};

/**
 * Hook to get modal state
 */
export const useModals = () => {
  const modals = useAppStore((state) => state.ui.modals);
  const toggle = useAppStore((state) => state.toggleModal);

  return { modals, toggle };
};

/**
 * Hook to get loading state
 */
export const useLoading = () => {
  const isLoading = useAppStore((state) => state.ui.isLoading);
  const setLoading = useAppStore((state) => state.setLoading);

  return { isLoading, setLoading };
};

/**
 * Hook to get store actions
 */
export const useStoreActions = () => {
  const setUser = useAppStore((state) => state.setUser);
  const updatePreferences = useAppStore((state) => state.updatePreferences);
  const setMobile = useAppStore((state) => state.setMobile);
  const resetState = useAppStore((state) => state.resetState);

  return { setUser, updatePreferences, setMobile, resetState };
};

/**
 * Hook to get chat state and actions
 */
export const useChatStore = () => {
  const threads = useAppStore((state) => state.chat.threads);
  const currentThreadId = useAppStore((state) => state.chat.currentThreadId);
  const createThread = useAppStore((state) => state.createThread);
  const getThread = useAppStore((state) => state.getThread);
  const updateThread = useAppStore((state) => state.updateThread);
  const deleteThread = useAppStore((state) => state.deleteThread);
  const setCurrentThread = useAppStore((state) => state.setCurrentThread);
  const updateThreadMessages = useAppStore(
    (state) => state.updateThreadMessages,
  );
  const getThreadMessages = useAppStore((state) => state.getThreadMessages);
  const getAllThreads = useAppStore((state) => state.getAllThreads);
  const clearAllThreads = useAppStore((state) => state.clearAllThreads);

  return {
    threads,
    currentThreadId,
    createThread,
    getThread,
    updateThread,
    deleteThread,
    setCurrentThread,
    updateThreadMessages,
    getThreadMessages,
    getAllThreads,
    clearAllThreads,
  };
};

/**
 * Hook to get a specific thread
 */
export const useThread = (threadId?: string) => {
  const threads = useAppStore((state) => state.chat.threads);
  return threadId ? threads[threadId] : undefined;
};

/**
 * Hook to get all threads with loading state
 */
export const useThreads = () => {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const getAllThreads = useAppStore((state) => state.getAllThreads);

  useEffect(() => {
    const loadThreads = async () => {
      try {
        setIsLoading(true);
        const threads = await getAllThreads();
        setThreads(threads);
      } catch (error) {
        console.error('Error loading threads:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadThreads();
  }, [getAllThreads]);

  return { threads, isLoading };
};

/**
 * Hook to get current thread
 */
export const useCurrentThread = () => {
  const currentThreadId = useAppStore((state) => state.chat.currentThreadId);
  const threads = useAppStore((state) => state.chat.threads);
  return currentThreadId ? threads[currentThreadId] : undefined;
};
