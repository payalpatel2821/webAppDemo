import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DeleteConfirmationModal from './DeleteConfirmationModal'

describe('DeleteConfirmationModal', () => {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the delete confirmation heading and warning text', () => {
    render(<DeleteConfirmationModal onConfirm={onConfirm} onCancel={onCancel} />)
    expect(screen.getByText('Delete task?')).toBeInTheDocument()
    expect(screen.getByText('This action cannot be undone.')).toBeInTheDocument()
  })

  it('renders Cancel and Delete buttons', () => {
    render(<DeleteConfirmationModal onConfirm={onConfirm} onCancel={onCancel} />)
    expect(screen.getByText('Cancel')).toBeInTheDocument()
    expect(screen.getByText('Delete')).toBeInTheDocument()
  })

  it('calls onConfirm when Delete button is clicked', async () => {
    const user = userEvent.setup()
    render(<DeleteConfirmationModal onConfirm={onConfirm} onCancel={onCancel} />)
    await user.click(screen.getByText('Delete'))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('calls onCancel when Cancel button is clicked', async () => {
    const user = userEvent.setup()
    render(<DeleteConfirmationModal onConfirm={onConfirm} onCancel={onCancel} />)
    await user.click(screen.getByText('Cancel'))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('does not call onCancel when Delete is clicked', async () => {
    const user = userEvent.setup()
    render(<DeleteConfirmationModal onConfirm={onConfirm} onCancel={onCancel} />)
    await user.click(screen.getByText('Delete'))
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('does not call onConfirm when Cancel is clicked', async () => {
    const user = userEvent.setup()
    render(<DeleteConfirmationModal onConfirm={onConfirm} onCancel={onCancel} />)
    await user.click(screen.getByText('Cancel'))
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
