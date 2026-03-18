import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskCard from './TaskCard'

// Mock dateUtils
vi.mock('../utils/dateUtils', () => ({
  formatDeadline: vi.fn((d) => `Formatted: ${d}`),
  isOverdue: vi.fn(() => false),
}))

import { isOverdue } from '../utils/dateUtils'

describe('TaskCard', () => {
  const baseTask = {
    id: 1,
    title: 'Test Task',
    description: 'Task description here',
    priority: 'MEDIUM',
    deadline: '2026-12-01T10:00:00Z',
    is_completed: false,
    reminder_enabled: false,
  }

  const defaultProps = {
    task: baseTask,
    onToggleComplete: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    isOverdue.mockReturnValue(false)
  })

  it('renders the task title', () => {
    render(<TaskCard {...defaultProps} />)
    expect(screen.getByText('Test Task')).toBeInTheDocument()
  })

  it('renders the task description', () => {
    render(<TaskCard {...defaultProps} />)
    expect(screen.getByText('Task description here')).toBeInTheDocument()
  })

  it('renders the formatted deadline', () => {
    render(<TaskCard {...defaultProps} />)
    expect(screen.getByText('Formatted: 2026-12-01T10:00:00Z')).toBeInTheDocument()
  })

  describe('priority badge colors', () => {
    it('renders HIGH priority badge with red styling', () => {
      render(<TaskCard {...defaultProps} task={{ ...baseTask, priority: 'HIGH' }} />)
      const badge = screen.getByText('HIGH')
      expect(badge.className).toContain('bg-red-100')
      expect(badge.className).toContain('text-red-700')
    })

    it('renders MEDIUM priority badge with amber styling', () => {
      render(<TaskCard {...defaultProps} task={{ ...baseTask, priority: 'MEDIUM' }} />)
      const badge = screen.getByText('MEDIUM')
      expect(badge.className).toContain('bg-amber-100')
      expect(badge.className).toContain('text-amber-700')
    })

    it('renders LOW priority badge with green styling', () => {
      render(<TaskCard {...defaultProps} task={{ ...baseTask, priority: 'LOW' }} />)
      const badge = screen.getByText('LOW')
      expect(badge.className).toContain('bg-emerald-100')
      expect(badge.className).toContain('text-emerald-700')
    })
  })

  describe('completed task', () => {
    it('applies line-through styling when task is completed', () => {
      render(<TaskCard {...defaultProps} task={{ ...baseTask, is_completed: true }} />)
      const titleEl = screen.getByText('Test Task')
      expect(titleEl.className).toContain('line-through')
    })

    it('applies opacity styling when task is completed', () => {
      const { container } = render(<TaskCard {...defaultProps} task={{ ...baseTask, is_completed: true }} />)
      expect(container.firstChild.className).toContain('opacity-60')
    })

    it('checkbox is checked when task is completed', () => {
      render(<TaskCard {...defaultProps} task={{ ...baseTask, is_completed: true }} />)
      const checkbox = screen.getByRole('checkbox')
      expect(checkbox).toBeChecked()
    })
  })

  describe('overdue task', () => {
    it('shows OVERDUE badge when task is overdue and not completed', () => {
      isOverdue.mockReturnValue(true)
      render(<TaskCard {...defaultProps} />)
      expect(screen.getByText('OVERDUE')).toBeInTheDocument()
    })

    it('applies red ring styling when overdue', () => {
      isOverdue.mockReturnValue(true)
      const { container } = render(<TaskCard {...defaultProps} />)
      expect(container.firstChild.className).toContain('ring-red-200')
    })

    it('does not show OVERDUE badge when task is completed even if past deadline', () => {
      isOverdue.mockReturnValue(true)
      render(<TaskCard {...defaultProps} task={{ ...baseTask, is_completed: true }} />)
      expect(screen.queryByText('OVERDUE')).not.toBeInTheDocument()
    })
  })

  describe('interactions', () => {
    it('calls onToggleComplete when checkbox is clicked', async () => {
      const user = userEvent.setup()
      render(<TaskCard {...defaultProps} />)
      await user.click(screen.getByRole('checkbox'))
      expect(defaultProps.onToggleComplete).toHaveBeenCalledWith(1)
    })

    it('calls onEdit with the task when edit button is clicked', async () => {
      const user = userEvent.setup()
      render(<TaskCard {...defaultProps} />)
      await user.click(screen.getByTitle('Edit'))
      expect(defaultProps.onEdit).toHaveBeenCalledWith(baseTask)
    })

    it('calls onDelete with the task id when delete button is clicked', async () => {
      const user = userEvent.setup()
      render(<TaskCard {...defaultProps} />)
      await user.click(screen.getByTitle('Delete'))
      expect(defaultProps.onDelete).toHaveBeenCalledWith(1)
    })
  })

  describe('edge cases', () => {
    it('renders without description when not provided', () => {
      render(<TaskCard {...defaultProps} task={{ ...baseTask, description: null }} />)
      expect(screen.getByText('Test Task')).toBeInTheDocument()
      expect(screen.queryByText('Task description here')).not.toBeInTheDocument()
    })

    it('handles unknown priority gracefully (falls back to MEDIUM config)', () => {
      render(<TaskCard {...defaultProps} task={{ ...baseTask, priority: 'UNKNOWN' }} />)
      const badge = screen.getByText('UNKNOWN')
      expect(badge.className).toContain('bg-amber-100')
    })
  })
})
