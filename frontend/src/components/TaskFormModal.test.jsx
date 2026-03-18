import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskFormModal from './TaskFormModal'

// Mock DateTimePicker to simplify testing
vi.mock('./DateTimePicker', () => ({
  default: ({ value, onChange, placeholder }) => (
    <input
      data-testid="datetime-picker"
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  ),
}))

// Helper: the label "Title *" is not linked via htmlFor, so we find the input
// as the first textbox (type="text" required input)
function getTitleInput() {
  return screen.getAllByRole('textbox')[0]
}

describe('TaskFormModal', () => {
  const onSave = vi.fn()
  const onClose = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    onSave.mockResolvedValue(undefined)
  })

  describe('create mode (task=null)', () => {
    it('renders "New Task" heading', () => {
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)
      expect(screen.getByText('New Task')).toBeInTheDocument()
    })

    it('renders "Create task" submit button', () => {
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)
      expect(screen.getByText('Create task')).toBeInTheDocument()
    })

    it('renders empty form fields', () => {
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)
      const titleInput = getTitleInput()
      expect(titleInput.value).toBe('')
    })

    it('defaults priority to MEDIUM', () => {
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)
      const select = screen.getByRole('combobox')
      expect(select.value).toBe('MEDIUM')
    })
  })

  describe('edit mode (task provided)', () => {
    const existingTask = {
      id: 1,
      title: 'Existing Task',
      description: 'Existing description',
      priority: 'HIGH',
      deadline: '2026-12-15T14:30:00Z',
      reminder_enabled: true,
      reminder_offset_minutes: 30,
    }

    it('renders "Edit Task" heading', () => {
      render(<TaskFormModal task={existingTask} onSave={onSave} onClose={onClose} />)
      expect(screen.getByText('Edit Task')).toBeInTheDocument()
    })

    it('renders "Save changes" submit button', () => {
      render(<TaskFormModal task={existingTask} onSave={onSave} onClose={onClose} />)
      expect(screen.getByText('Save changes')).toBeInTheDocument()
    })

    it('pre-fills the title field', () => {
      render(<TaskFormModal task={existingTask} onSave={onSave} onClose={onClose} />)
      const titleInput = getTitleInput()
      expect(titleInput.value).toBe('Existing Task')
    })

    it('pre-fills the priority select', () => {
      render(<TaskFormModal task={existingTask} onSave={onSave} onClose={onClose} />)
      const select = screen.getByRole('combobox')
      expect(select.value).toBe('HIGH')
    })

    it('shows reminder offset when reminder is enabled', () => {
      render(<TaskFormModal task={existingTask} onSave={onSave} onClose={onClose} />)
      expect(screen.getByText('Remind me (minutes before deadline)')).toBeInTheDocument()
      const offsetInput = screen.getByRole('spinbutton')
      expect(offsetInput.value).toBe('30')
    })
  })

  describe('form validation', () => {
    it('shows error when title is whitespace-only on submit', async () => {
      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)

      const picker = screen.getByTestId('datetime-picker')
      await user.clear(picker)
      await user.type(picker, '2026-12-15T10:00')

      const titleInput = getTitleInput()
      await user.type(titleInput, '   ')

      await user.click(screen.getByText('Create task'))
      expect(screen.getByText('Title is required.')).toBeInTheDocument()
      expect(onSave).not.toHaveBeenCalled()
    })

    it('shows error when deadline is empty', async () => {
      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)
      const titleInput = getTitleInput()
      await user.type(titleInput, 'Valid Title')

      await user.click(screen.getByText('Create task'))
      expect(screen.getByText('Deadline is required.')).toBeInTheDocument()
      expect(onSave).not.toHaveBeenCalled()
    })

    it('shows error when deadline is in the past', async () => {
      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)

      const titleInput = getTitleInput()
      await user.type(titleInput, 'Valid Title')

      const picker = screen.getByTestId('datetime-picker')
      await user.type(picker, '2020-01-01T10:00')

      await user.click(screen.getByText('Create task'))
      expect(screen.getByText('Deadline must be in the future.')).toBeInTheDocument()
      expect(onSave).not.toHaveBeenCalled()
    })

    it('shows reminder offset input as required when reminder is enabled', async () => {
      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)

      const titleInput = getTitleInput()
      await user.type(titleInput, 'Valid Title')

      const picker = screen.getByTestId('datetime-picker')
      await user.type(picker, '2026-12-15T10:00')

      // Enable reminder
      const checkbox = screen.getByRole('checkbox')
      await user.click(checkbox)

      // The reminder offset input should appear and be required
      const offsetInput = screen.getByRole('spinbutton')
      expect(offsetInput).toBeRequired()
      expect(offsetInput.value).toBe('')

      // Attempting to submit should not call onSave because the offset is empty
      await user.click(screen.getByText('Create task'))
      expect(onSave).not.toHaveBeenCalled()
    })
  })

  describe('successful submission', () => {
    it('calls onSave with correct payload and then onClose', async () => {
      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)

      const titleInput = getTitleInput()
      await user.type(titleInput, 'New Task Title')

      const picker = screen.getByTestId('datetime-picker')
      await user.type(picker, '2026-12-15T10:00')

      await user.click(screen.getByText('Create task'))

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledTimes(1)
      })

      const payload = onSave.mock.calls[0][0]
      expect(payload.title).toBe('New Task Title')
      expect(payload.priority).toBe('MEDIUM')
      expect(payload.reminder_enabled).toBe(false)

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled()
      })
    })

    it('shows "Saving..." text while submitting', async () => {
      let resolvePromise
      onSave.mockReturnValue(new Promise((resolve) => { resolvePromise = resolve }))

      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)

      const titleInput = getTitleInput()
      await user.type(titleInput, 'Test Task')

      const picker = screen.getByTestId('datetime-picker')
      await user.type(picker, '2026-12-15T10:00')

      await user.click(screen.getByText('Create task'))

      expect(screen.getByText(/Saving/)).toBeInTheDocument()

      resolvePromise()
      await waitFor(() => {
        expect(onClose).toHaveBeenCalled()
      })
    })
  })

  describe('error handling', () => {
    it('displays API error message when onSave rejects', async () => {
      onSave.mockRejectedValue({
        response: { data: { detail: 'Server validation error' } },
      })

      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)

      const titleInput = getTitleInput()
      await user.type(titleInput, 'Test Task')

      const picker = screen.getByTestId('datetime-picker')
      await user.type(picker, '2026-12-15T10:00')

      await user.click(screen.getByText('Create task'))

      await waitFor(() => {
        expect(screen.getByText('Server validation error')).toBeInTheDocument()
      })
      expect(onClose).not.toHaveBeenCalled()
    })

    it('displays generic error when error detail is not a string', async () => {
      onSave.mockRejectedValue({
        response: { data: { detail: [{ msg: 'field error' }] } },
      })

      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)

      const titleInput = getTitleInput()
      await user.type(titleInput, 'Test Task')

      const picker = screen.getByTestId('datetime-picker')
      await user.type(picker, '2026-12-15T10:00')

      await user.click(screen.getByText('Create task'))

      await waitFor(() => {
        expect(screen.getByText('Validation error.')).toBeInTheDocument()
      })
    })
  })

  describe('cancel action', () => {
    it('calls onClose when Cancel button is clicked', async () => {
      const user = userEvent.setup()
      render(<TaskFormModal task={null} onSave={onSave} onClose={onClose} />)
      await user.click(screen.getByText('Cancel'))
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onSave).not.toHaveBeenCalled()
    })
  })
})
