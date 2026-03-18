import { render, screen, act } from '@testing-library/react'
import { ToastProvider, useToast } from './NotificationToast'

// Helper component that triggers toasts
function ToastTrigger({ type, message }) {
  const toast = useToast()
  return (
    <button onClick={() => toast[type](message)}>
      Show {type}
    </button>
  )
}

function renderWithToast(ui) {
  return render(<ToastProvider>{ui}</ToastProvider>)
}

describe('NotificationToast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders children without toasts initially', () => {
    renderWithToast(<div>Child content</div>)
    expect(screen.getByText('Child content')).toBeInTheDocument()
  })

  it('displays an error toast when toast.error is called', () => {
    renderWithToast(<ToastTrigger type="error" message="Something went wrong" />)
    act(() => {
      screen.getByText('Show error').click()
    })
    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
  })

  it('displays a success toast when toast.success is called', () => {
    renderWithToast(<ToastTrigger type="success" message="Task created!" />)
    act(() => {
      screen.getByText('Show success').click()
    })
    expect(screen.getByText('Task created!')).toBeInTheDocument()
  })

  it('applies red styling to error toasts', () => {
    renderWithToast(<ToastTrigger type="error" message="Error msg" />)
    act(() => {
      screen.getByText('Show error').click()
    })
    const toastEl = screen.getByText('Error msg').closest('div')
    expect(toastEl.className).toContain('bg-red-500')
  })

  it('applies green styling to success toasts', () => {
    renderWithToast(<ToastTrigger type="success" message="Success msg" />)
    act(() => {
      screen.getByText('Show success').click()
    })
    const toastEl = screen.getByText('Success msg').closest('div')
    expect(toastEl.className).toContain('bg-emerald-500')
  })

  it('auto-dismisses toast after 4 seconds', () => {
    renderWithToast(<ToastTrigger type="error" message="Disappearing toast" />)
    act(() => {
      screen.getByText('Show error').click()
    })
    expect(screen.getByText('Disappearing toast')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(screen.queryByText('Disappearing toast')).not.toBeInTheDocument()
  })

  it('can display multiple toasts simultaneously', () => {
    function MultiTrigger() {
      const toast = useToast()
      return (
        <>
          <button onClick={() => toast.error('Error one')}>Err1</button>
          <button onClick={() => toast.success('Success one')}>Suc1</button>
        </>
      )
    }
    renderWithToast(<MultiTrigger />)
    act(() => {
      screen.getByText('Err1').click()
      screen.getByText('Suc1').click()
    })
    expect(screen.getByText('Error one')).toBeInTheDocument()
    expect(screen.getByText('Success one')).toBeInTheDocument()
  })
})
