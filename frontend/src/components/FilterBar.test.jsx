import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FilterBar from './FilterBar'

describe('FilterBar', () => {
  const defaultProps = {
    filter: 'all',
    sort: 'created_at',
    onFilterChange: vi.fn(),
    onSortChange: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders all filter buttons', () => {
    render(<FilterBar {...defaultProps} />)
    expect(screen.getByText('All')).toBeInTheDocument()
    expect(screen.getByText('Pending')).toBeInTheDocument()
    expect(screen.getByText('Done')).toBeInTheDocument()
    expect(screen.getByText('Today')).toBeInTheDocument()
    expect(screen.getByText('High Priority')).toBeInTheDocument()
  })

  it('renders the sort dropdown with all options', () => {
    render(<FilterBar {...defaultProps} />)
    const select = screen.getByRole('combobox')
    expect(select).toBeInTheDocument()
    expect(screen.getByText('Deadline')).toBeInTheDocument()
    expect(screen.getByText('Priority')).toBeInTheDocument()
    expect(screen.getByText('Date Created')).toBeInTheDocument()
  })

  it('calls onFilterChange when a filter button is clicked', async () => {
    const user = userEvent.setup()
    render(<FilterBar {...defaultProps} />)
    await user.click(screen.getByText('Pending'))
    expect(defaultProps.onFilterChange).toHaveBeenCalledWith('pending')
  })

  it('calls onFilterChange with "completed" when Done is clicked', async () => {
    const user = userEvent.setup()
    render(<FilterBar {...defaultProps} />)
    await user.click(screen.getByText('Done'))
    expect(defaultProps.onFilterChange).toHaveBeenCalledWith('completed')
  })

  it('calls onFilterChange with "high" when High Priority is clicked', async () => {
    const user = userEvent.setup()
    render(<FilterBar {...defaultProps} />)
    await user.click(screen.getByText('High Priority'))
    expect(defaultProps.onFilterChange).toHaveBeenCalledWith('high')
  })

  it('calls onSortChange when sort dropdown value changes', async () => {
    const user = userEvent.setup()
    render(<FilterBar {...defaultProps} />)
    const select = screen.getByRole('combobox')
    await user.selectOptions(select, 'deadline')
    expect(defaultProps.onSortChange).toHaveBeenCalledWith('deadline')
  })

  it('shows the current sort value as selected', () => {
    render(<FilterBar {...defaultProps} sort="priority" />)
    const select = screen.getByRole('combobox')
    expect(select.value).toBe('priority')
  })

  it('applies active styling to the currently selected filter', () => {
    render(<FilterBar {...defaultProps} filter="pending" />)
    const pendingBtn = screen.getByText('Pending')
    expect(pendingBtn.className).toContain('from-indigo-600')
  })

  it('applies inactive styling to non-selected filters', () => {
    render(<FilterBar {...defaultProps} filter="all" />)
    const pendingBtn = screen.getByText('Pending')
    expect(pendingBtn.className).toContain('bg-white')
  })
})
