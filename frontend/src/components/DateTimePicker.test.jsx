import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DateTimePicker from './DateTimePicker'

describe('DateTimePicker', () => {
  const onChange = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    // Set a fixed "now" so calendar tests are deterministic
    vi.setSystemTime(new Date(2026, 2, 1, 10, 0)) // March 1, 2026
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders placeholder text when no value is set', () => {
    render(<DateTimePicker value="" onChange={onChange} placeholder="Pick date & time" />)
    expect(screen.getByText('Pick date & time')).toBeInTheDocument()
  })

  it('renders the formatted date when value is set', () => {
    render(<DateTimePicker value="2026-03-15T14:30" onChange={onChange} />)
    // Should display something like "Sun, Mar 15, 2026 . 02:30 PM"
    expect(screen.getByText(/Mar/)).toBeInTheDocument()
    expect(screen.getByText(/2026/)).toBeInTheDocument()
  })

  it('opens calendar popover when trigger button is clicked', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))
    // Calendar should show March (current month)
    expect(screen.getByText('March')).toBeInTheDocument()
    expect(screen.getByText('2026')).toBeInTheDocument()
  })

  it('renders weekday headers in the calendar', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))
    expect(screen.getByText('Su')).toBeInTheDocument()
    expect(screen.getByText('Mo')).toBeInTheDocument()
    expect(screen.getByText('Fr')).toBeInTheDocument()
    expect(screen.getByText('Sa')).toBeInTheDocument()
  })

  it('shows hint text to select a day to pick time', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))
    expect(screen.getByText('SELECT A DAY TO PICK TIME')).toBeInTheDocument()
  })

  it('navigates to next month when next button is clicked', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))
    // Click the right arrow to go to April
    const nextBtn = screen.getAllByRole('button').find(
      (btn) => btn.textContent.trim() === '\u203A'
    )
    await user.click(nextBtn)
    expect(screen.getByText('April')).toBeInTheDocument()
  })

  it('navigates to previous month when prev button is clicked', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))
    const prevBtn = screen.getAllByRole('button').find(
      (btn) => btn.textContent.trim() === '\u2039'
    )
    await user.click(prevBtn)
    expect(screen.getByText('February')).toBeInTheDocument()
  })

  it('switches to time step after clicking a future day', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))

    // Click day 15 (future date in March 2026)
    const dayButtons = screen.getAllByRole('button').filter(
      (btn) => btn.textContent.trim() === '15' && !btn.disabled
    )
    await user.click(dayButtons[0])

    // Time step should show Hour section
    expect(screen.getByText('Hour')).toBeInTheDocument()
    expect(screen.getByText('Minute')).toBeInTheDocument()
    expect(onChange).toHaveBeenCalled()
  })

  it('calls onChange when a day is selected', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))

    const dayButtons = screen.getAllByRole('button').filter(
      (btn) => btn.textContent.trim() === '20' && !btn.disabled
    )
    await user.click(dayButtons[0])

    expect(onChange).toHaveBeenCalled()
    const calledWith = onChange.mock.calls[0][0]
    expect(calledWith).toContain('2026-03-20')
  })

  it('disables past dates', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))

    // Navigate to February (past month)
    const prevBtn = screen.getAllByRole('button').find(
      (btn) => btn.textContent.trim() === '\u2039'
    )
    await user.click(prevBtn)

    // Day 1 of February 2026 should be disabled (past)
    const dayOne = screen.getAllByRole('button').find(
      (btn) => btn.textContent.trim() === '1' && btn.disabled
    )
    expect(dayOne).toBeTruthy()
  })

  it('shows Confirm button in time step', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))

    const dayButtons = screen.getAllByRole('button').filter(
      (btn) => btn.textContent.trim() === '15' && !btn.disabled
    )
    await user.click(dayButtons[0])

    const confirmBtn = screen.getAllByRole('button').find(
      (btn) => btn.textContent.includes('Confirm')
    )
    expect(confirmBtn).toBeTruthy()
  })

  it('has a Back button in time step that returns to date step', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<DateTimePicker value="" onChange={onChange} />)
    await user.click(screen.getByRole('button'))

    // Select a day to go to time step
    const dayButtons = screen.getAllByRole('button').filter(
      (btn) => btn.textContent.trim() === '15' && !btn.disabled
    )
    await user.click(dayButtons[0])

    expect(screen.getByText('Hour')).toBeInTheDocument()

    // Click Back
    const backBtn = screen.getAllByRole('button').find(
      (btn) => btn.textContent.includes('Back')
    )
    await user.click(backBtn)

    // Should be back on date step
    expect(screen.getByText('March')).toBeInTheDocument()
    expect(screen.getByText('SELECT A DAY TO PICK TIME')).toBeInTheDocument()
  })
})
