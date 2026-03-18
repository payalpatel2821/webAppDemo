import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Navbar from './Navbar'

// Mock useAuth
const mockLogout = vi.fn()
const mockUseAuth = vi.fn()

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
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

function renderNavbar() {
  return render(
    <MemoryRouter>
      <Navbar />
    </MemoryRouter>
  )
}

describe('Navbar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('when authenticated', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { name: 'John Doe', email: 'john@test.com' },
        isAuthenticated: true,
        logout: mockLogout,
      })
    })

    it('renders the app name "Daily Planner"', () => {
      renderNavbar()
      expect(screen.getByText('Daily Planner')).toBeInTheDocument()
    })

    it('renders the user name', () => {
      renderNavbar()
      expect(screen.getByText('John Doe')).toBeInTheDocument()
    })

    it('renders user initials', () => {
      renderNavbar()
      expect(screen.getByText('JD')).toBeInTheDocument()
    })

    it('renders the Logout button', () => {
      renderNavbar()
      expect(screen.getByText('Logout')).toBeInTheDocument()
    })

    it('calls logout and navigates to /login when Logout is clicked', async () => {
      const user = userEvent.setup()
      renderNavbar()
      await user.click(screen.getByText('Logout'))
      expect(mockLogout).toHaveBeenCalledTimes(1)
      expect(mockNavigate).toHaveBeenCalledWith('/login')
    })

    it('does not show Login or Register links', () => {
      renderNavbar()
      expect(screen.queryByText('Login')).not.toBeInTheDocument()
      expect(screen.queryByText('Register')).not.toBeInTheDocument()
    })
  })

  describe('when not authenticated', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        logout: mockLogout,
      })
    })

    it('renders Login and Register links', () => {
      renderNavbar()
      expect(screen.getByText('Login')).toBeInTheDocument()
      expect(screen.getByText('Register')).toBeInTheDocument()
    })

    it('does not render Logout button', () => {
      renderNavbar()
      expect(screen.queryByText('Logout')).not.toBeInTheDocument()
    })

    it('does not render user name or initials', () => {
      renderNavbar()
      expect(screen.queryByText('JD')).not.toBeInTheDocument()
    })
  })

  describe('edge cases', () => {
    it('handles user with single name', () => {
      mockUseAuth.mockReturnValue({
        user: { name: 'Alice' },
        isAuthenticated: true,
        logout: mockLogout,
      })
      renderNavbar()
      expect(screen.getByText('A')).toBeInTheDocument()
    })

    it('handles null user when authenticated (loading edge)', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: true,
        logout: mockLogout,
      })
      renderNavbar()
      expect(screen.getByText('?')).toBeInTheDocument()
    })
  })
})
