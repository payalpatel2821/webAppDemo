import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Register from './Register'

// Mock useAuth
const mockRegister = vi.fn()
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    register: mockRegister,
  }),
}))

// Mock useToast
const mockToastError = vi.fn()
vi.mock('../components/NotificationToast', () => ({
  useToast: () => ({
    error: mockToastError,
    success: vi.fn(),
  }),
}))

// Mock useNavigate
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

function renderRegister() {
  return render(
    <MemoryRouter>
      <Register />
    </MemoryRouter>
  )
}

describe('Register', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRegister.mockResolvedValue(undefined)
  })

  describe('rendering', () => {
    it('renders the "Create an account" heading', () => {
      renderRegister()
      expect(screen.getByText('Create an account')).toBeInTheDocument()
    })

    it('renders name, email, and password fields', () => {
      renderRegister()
      expect(screen.getByPlaceholderText('Your name')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('Min. 8 characters')).toBeInTheDocument()
    })

    it('renders the "Create account" submit button', () => {
      renderRegister()
      expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument()
    })

    it('renders a link to the login page', () => {
      renderRegister()
      expect(screen.getByText('Sign in')).toBeInTheDocument()
    })
  })

  describe('password validation', () => {
    it('shows error toast when password is less than 8 characters', async () => {
      const user = userEvent.setup()
      renderRegister()

      await user.type(screen.getByPlaceholderText('Your name'), 'Jane')
      await user.type(screen.getByPlaceholderText('you@example.com'), 'jane@test.com')
      await user.type(screen.getByPlaceholderText('Min. 8 characters'), 'short')

      await user.click(screen.getByRole('button', { name: /create account/i }))

      expect(mockToastError).toHaveBeenCalledWith('Password must be at least 8 characters.')
      expect(mockRegister).not.toHaveBeenCalled()
    })
  })

  describe('form submission - success', () => {
    it('calls register with name, email, password and navigates to dashboard', async () => {
      const user = userEvent.setup()
      renderRegister()

      await user.type(screen.getByPlaceholderText('Your name'), 'Jane Doe')
      await user.type(screen.getByPlaceholderText('you@example.com'), 'jane@test.com')
      await user.type(screen.getByPlaceholderText('Min. 8 characters'), 'securepassword')

      await user.click(screen.getByRole('button', { name: /create account/i }))

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith('Jane Doe', 'jane@test.com', 'securepassword')
      })

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
      })
    })

    it('shows "Creating account..." while loading', async () => {
      let resolveRegister
      mockRegister.mockReturnValue(new Promise((resolve) => { resolveRegister = resolve }))

      const user = userEvent.setup()
      renderRegister()

      await user.type(screen.getByPlaceholderText('Your name'), 'Jane')
      await user.type(screen.getByPlaceholderText('you@example.com'), 'jane@test.com')
      await user.type(screen.getByPlaceholderText('Min. 8 characters'), 'securepassword')

      await user.click(screen.getByRole('button', { name: /create account/i }))

      expect(screen.getByText(/Creating account/)).toBeInTheDocument()

      resolveRegister()
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalled()
      })
    })
  })

  describe('form submission - error', () => {
    it('shows error toast with API error message on failed registration', async () => {
      mockRegister.mockRejectedValue({
        response: { data: { detail: 'Email already registered' } },
      })

      const user = userEvent.setup()
      renderRegister()

      await user.type(screen.getByPlaceholderText('Your name'), 'Jane')
      await user.type(screen.getByPlaceholderText('you@example.com'), 'existing@test.com')
      await user.type(screen.getByPlaceholderText('Min. 8 characters'), 'securepassword')

      await user.click(screen.getByRole('button', { name: /create account/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Email already registered')
      })
      expect(mockNavigate).not.toHaveBeenCalled()
    })

    it('shows generic error message when no detail is provided', async () => {
      mockRegister.mockRejectedValue(new Error('Network Error'))

      const user = userEvent.setup()
      renderRegister()

      await user.type(screen.getByPlaceholderText('Your name'), 'Jane')
      await user.type(screen.getByPlaceholderText('you@example.com'), 'jane@test.com')
      await user.type(screen.getByPlaceholderText('Min. 8 characters'), 'securepassword')

      await user.click(screen.getByRole('button', { name: /create account/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Registration failed. Please try again.')
      })
    })

    it('shows generic error when detail is not a string', async () => {
      mockRegister.mockRejectedValue({
        response: { data: { detail: [{ msg: 'field error' }] } },
      })

      const user = userEvent.setup()
      renderRegister()

      await user.type(screen.getByPlaceholderText('Your name'), 'Jane')
      await user.type(screen.getByPlaceholderText('you@example.com'), 'jane@test.com')
      await user.type(screen.getByPlaceholderText('Min. 8 characters'), 'securepassword')

      await user.click(screen.getByRole('button', { name: /create account/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Registration failed.')
      })
    })

    it('re-enables button after registration error', async () => {
      mockRegister.mockRejectedValue(new Error('fail'))

      const user = userEvent.setup()
      renderRegister()

      await user.type(screen.getByPlaceholderText('Your name'), 'Jane')
      await user.type(screen.getByPlaceholderText('you@example.com'), 'jane@test.com')
      await user.type(screen.getByPlaceholderText('Min. 8 characters'), 'securepassword')

      await user.click(screen.getByRole('button', { name: /create account/i }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /create account/i })).not.toBeDisabled()
      })
    })
  })
})
