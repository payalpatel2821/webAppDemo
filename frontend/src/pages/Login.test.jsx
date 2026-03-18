import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Login from './Login'

// Mock useAuth
const mockLogin = vi.fn()
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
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

function renderLogin() {
  return render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  )
}

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockLogin.mockResolvedValue(undefined)
  })

  describe('rendering', () => {
    it('renders the "Welcome back" heading', () => {
      renderLogin()
      expect(screen.getByText('Welcome back')).toBeInTheDocument()
    })

    it('renders email and password input fields', () => {
      renderLogin()
      expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/••••••••/)).toBeInTheDocument()
    })

    it('renders the "Sign in" submit button', () => {
      renderLogin()
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    })

    it('renders a link to the register page', () => {
      renderLogin()
      expect(screen.getByText('Create one')).toBeInTheDocument()
    })

    it('renders the brand panel text', () => {
      renderLogin()
      expect(screen.getAllByText('Daily Planner').length).toBeGreaterThan(0)
    })
  })

  describe('form submission - success', () => {
    it('calls login with email and password and navigates to dashboard', async () => {
      const user = userEvent.setup()
      renderLogin()

      await user.type(screen.getByPlaceholderText('you@example.com'), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••••/), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123')
      })

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
      })
    })

    it('shows "Signing in..." while loading', async () => {
      let resolveLogin
      mockLogin.mockReturnValue(new Promise((resolve) => { resolveLogin = resolve }))

      const user = userEvent.setup()
      renderLogin()

      await user.type(screen.getByPlaceholderText('you@example.com'), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••••/), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      expect(screen.getByText(/Signing in/)).toBeInTheDocument()

      resolveLogin()
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalled()
      })
    })

    it('disables the submit button while loading', async () => {
      let resolveLogin
      mockLogin.mockReturnValue(new Promise((resolve) => { resolveLogin = resolve }))

      const user = userEvent.setup()
      renderLogin()

      await user.type(screen.getByPlaceholderText('you@example.com'), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••••/), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      const btn = screen.getByRole('button', { name: /signing in/i })
      expect(btn).toBeDisabled()

      resolveLogin()
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalled()
      })
    })
  })

  describe('form submission - error', () => {
    it('shows error toast with API error message on failed login', async () => {
      mockLogin.mockRejectedValue({
        response: { data: { detail: 'Invalid credentials' } },
      })

      const user = userEvent.setup()
      renderLogin()

      await user.type(screen.getByPlaceholderText('you@example.com'), 'bad@example.com')
      await user.type(screen.getByPlaceholderText(/••••••••/), 'wrongpassword')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Invalid credentials')
      })
      expect(mockNavigate).not.toHaveBeenCalled()
    })

    it('shows generic error message when no detail is provided', async () => {
      mockLogin.mockRejectedValue(new Error('Network Error'))

      const user = userEvent.setup()
      renderLogin()

      await user.type(screen.getByPlaceholderText('you@example.com'), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••••/), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Login failed. Please try again.')
      })
    })

    it('re-enables the button after login error', async () => {
      mockLogin.mockRejectedValue(new Error('fail'))

      const user = userEvent.setup()
      renderLogin()

      await user.type(screen.getByPlaceholderText('you@example.com'), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••••/), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /sign in/i })).not.toBeDisabled()
      })
    })
  })
})
