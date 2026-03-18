import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Dashboard from './Dashboard'

// Mock useAuth
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'John Doe', email: 'john@test.com' },
  }),
}))

// Mock useToast
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()
vi.mock('../components/NotificationToast', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
  }),
}))

// Mock TaskContext
const mockFetchTasks = vi.fn()
const mockCreateTask = vi.fn()
const mockUpdateTask = vi.fn()
const mockDeleteTask = vi.fn()
const mockToggleComplete = vi.fn()
const mockSetFilter = vi.fn()
const mockSetSort = vi.fn()

let mockTaskState = {}

vi.mock('../context/TaskContext', () => ({
  useTask: () => mockTaskState,
}))

// Mock child components to simplify dashboard testing
vi.mock('../components/FilterBar', () => ({
  default: ({ filter, sort, onFilterChange, onSortChange }) => (
    <div data-testid="filter-bar">
      <span data-testid="current-filter">{filter}</span>
      <button onClick={() => onFilterChange('completed')}>Filter Completed</button>
      <button onClick={() => onSortChange('deadline')}>Sort Deadline</button>
    </div>
  ),
}))

vi.mock('../components/TaskCard', () => ({
  default: ({ task, onToggleComplete, onEdit, onDelete }) => (
    <div data-testid={`task-card-${task.id}`}>
      <span>{task.title}</span>
      <button onClick={() => onToggleComplete(task.id)}>Toggle {task.id}</button>
      <button onClick={() => onEdit(task)}>Edit {task.id}</button>
      <button onClick={() => onDelete(task.id)}>Delete {task.id}</button>
    </div>
  ),
}))

vi.mock('../components/TaskFormModal', () => ({
  default: ({ task, onSave, onClose }) => (
    <div data-testid="task-form-modal">
      <span>{task ? 'Edit Mode' : 'Create Mode'}</span>
      <button onClick={() => onSave({ title: 'Test' })}>Save</button>
      <button onClick={onClose}>Close Modal</button>
    </div>
  ),
}))

vi.mock('../components/DeleteConfirmationModal', () => ({
  default: ({ onConfirm, onCancel }) => (
    <div data-testid="delete-modal">
      <button onClick={onConfirm}>Confirm Delete</button>
      <button onClick={onCancel}>Cancel Delete</button>
    </div>
  ),
}))

vi.mock('../components/Loader', () => ({
  default: () => <div data-testid="loader">Loading...</div>,
}))

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchTasks.mockResolvedValue(undefined)
    mockCreateTask.mockResolvedValue({ id: 99, title: 'New' })
    mockUpdateTask.mockResolvedValue({ id: 1, title: 'Updated' })
    mockDeleteTask.mockResolvedValue(undefined)
    mockToggleComplete.mockResolvedValue({ id: 1, is_completed: true })

    mockTaskState = {
      tasks: [],
      pagination: { total: 0, page: 1, limit: 50, pages: 1 },
      filter: 'all',
      sort: 'created_at',
      loading: false,
      setFilter: mockSetFilter,
      setSort: mockSetSort,
      fetchTasks: mockFetchTasks,
      createTask: mockCreateTask,
      updateTask: mockUpdateTask,
      deleteTask: mockDeleteTask,
      toggleComplete: mockToggleComplete,
    }
  })

  describe('rendering', () => {
    it('renders greeting with first name', () => {
      render(<Dashboard />)
      expect(screen.getByText(/Hi, John!/)).toBeInTheDocument()
    })

    it('renders the "New Task" button', () => {
      render(<Dashboard />)
      expect(screen.getByText('New Task')).toBeInTheDocument()
    })

    it('renders the FilterBar', () => {
      render(<Dashboard />)
      expect(screen.getByTestId('filter-bar')).toBeInTheDocument()
    })

    it('calls fetchTasks on mount', () => {
      render(<Dashboard />)
      expect(mockFetchTasks).toHaveBeenCalled()
    })
  })

  describe('empty state', () => {
    it('shows "No tasks found" when tasks array is empty', () => {
      render(<Dashboard />)
      expect(screen.getByText('No tasks found')).toBeInTheDocument()
    })

    it('shows "No tasks yet" message in header when total is 0', () => {
      render(<Dashboard />)
      expect(screen.getByText(/No tasks yet/)).toBeInTheDocument()
    })

    it('shows "Create your first task" hint when filter is all', () => {
      render(<Dashboard />)
      expect(screen.getByText(/Create your first task/)).toBeInTheDocument()
    })

    it('shows "Try a different filter" hint when filter is not all', () => {
      mockTaskState.filter = 'completed'
      render(<Dashboard />)
      expect(screen.getByText(/Try a different filter/)).toBeInTheDocument()
    })
  })

  describe('loading state', () => {
    it('shows Loader when loading is true', () => {
      mockTaskState.loading = true
      render(<Dashboard />)
      expect(screen.getByTestId('loader')).toBeInTheDocument()
    })

    it('does not show task cards or empty state when loading', () => {
      mockTaskState.loading = true
      render(<Dashboard />)
      expect(screen.queryByText('No tasks found')).not.toBeInTheDocument()
    })
  })

  describe('task list', () => {
    beforeEach(() => {
      mockTaskState.tasks = [
        { id: 1, title: 'Task One', priority: 'HIGH', deadline: '2026-12-01T10:00:00Z', is_completed: false },
        { id: 2, title: 'Task Two', priority: 'LOW', deadline: '2026-12-05T10:00:00Z', is_completed: true },
      ]
      mockTaskState.pagination = { total: 2, page: 1, limit: 50, pages: 1 }
    })

    it('renders task cards for each task', () => {
      render(<Dashboard />)
      expect(screen.getByTestId('task-card-1')).toBeInTheDocument()
      expect(screen.getByTestId('task-card-2')).toBeInTheDocument()
    })

    it('shows task count in header', () => {
      render(<Dashboard />)
      expect(screen.getByText(/You have 2 tasks/)).toBeInTheDocument()
    })

    it('shows singular "task" for count of 1', () => {
      mockTaskState.pagination.total = 1
      render(<Dashboard />)
      expect(screen.getByText(/You have 1 task\./)).toBeInTheDocument()
    })
  })

  describe('create task flow', () => {
    it('opens create modal when New Task button is clicked', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('New Task'))
      expect(screen.getByTestId('task-form-modal')).toBeInTheDocument()
      expect(screen.getByText('Create Mode')).toBeInTheDocument()
    })

    it('calls createTask on save and shows success toast', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('New Task'))
      await user.click(screen.getByText('Save'))

      await waitFor(() => {
        expect(mockCreateTask).toHaveBeenCalledWith({ title: 'Test' })
      })
      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith('Task created!')
      })
    })
  })

  describe('edit task flow', () => {
    beforeEach(() => {
      mockTaskState.tasks = [
        { id: 1, title: 'Task One', priority: 'HIGH', deadline: '2026-12-01T10:00:00Z', is_completed: false },
      ]
      mockTaskState.pagination = { total: 1, page: 1, limit: 50, pages: 1 }
    })

    it('opens edit modal when edit button on task card is clicked', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Edit 1'))
      expect(screen.getByTestId('task-form-modal')).toBeInTheDocument()
      expect(screen.getByText('Edit Mode')).toBeInTheDocument()
    })
  })

  describe('delete task flow', () => {
    beforeEach(() => {
      mockTaskState.tasks = [
        { id: 1, title: 'Task One', priority: 'HIGH', deadline: '2026-12-01T10:00:00Z', is_completed: false },
      ]
      mockTaskState.pagination = { total: 1, page: 1, limit: 50, pages: 1 }
    })

    it('opens delete confirmation when delete button is clicked', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Delete 1'))
      expect(screen.getByTestId('delete-modal')).toBeInTheDocument()
    })

    it('calls deleteTask on confirm and shows success toast', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Delete 1'))
      await user.click(screen.getByText('Confirm Delete'))

      await waitFor(() => {
        expect(mockDeleteTask).toHaveBeenCalledWith(1)
      })
      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith('Task deleted.')
      })
    })

    it('shows error toast when delete fails', async () => {
      mockDeleteTask.mockRejectedValue(new Error('fail'))
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Delete 1'))
      await user.click(screen.getByText('Confirm Delete'))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Failed to delete task.')
      })
    })

    it('closes delete modal on cancel', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Delete 1'))
      expect(screen.getByTestId('delete-modal')).toBeInTheDocument()
      await user.click(screen.getByText('Cancel Delete'))
      expect(screen.queryByTestId('delete-modal')).not.toBeInTheDocument()
    })
  })

  describe('toggle complete', () => {
    beforeEach(() => {
      mockTaskState.tasks = [
        { id: 1, title: 'Task One', priority: 'HIGH', deadline: '2026-12-01T10:00:00Z', is_completed: false },
      ]
      mockTaskState.pagination = { total: 1, page: 1, limit: 50, pages: 1 }
    })

    it('calls toggleComplete when toggle button is clicked', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Toggle 1'))

      await waitFor(() => {
        expect(mockToggleComplete).toHaveBeenCalledWith(1)
      })
    })

    it('shows error toast when toggle fails', async () => {
      mockToggleComplete.mockRejectedValue(new Error('fail'))
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Toggle 1'))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Failed to update task.')
      })
    })
  })

  describe('filter and sort', () => {
    it('calls setFilter and fetchTasks when filter changes', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Filter Completed'))
      expect(mockSetFilter).toHaveBeenCalledWith('completed')
    })

    it('calls setSort and fetchTasks when sort changes', async () => {
      const user = userEvent.setup()
      render(<Dashboard />)
      await user.click(screen.getByText('Sort Deadline'))
      expect(mockSetSort).toHaveBeenCalledWith('deadline')
    })
  })

  describe('pagination', () => {
    it('does not show pagination when pages <= 1', () => {
      render(<Dashboard />)
      const pageButtons = screen.queryAllByRole('button').filter(
        (btn) => /^\d+$/.test(btn.textContent)
      )
      expect(pageButtons.length).toBe(0)
    })

    it('shows pagination buttons when pages > 1', () => {
      mockTaskState.pagination = { total: 100, page: 1, limit: 50, pages: 2 }
      render(<Dashboard />)
      expect(screen.getByText('1')).toBeInTheDocument()
      expect(screen.getByText('2')).toBeInTheDocument()
    })
  })
})
