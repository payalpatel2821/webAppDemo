import { render } from '@testing-library/react'
import Loader from './Loader'

describe('Loader', () => {
  it('renders the spinner element', () => {
    const { container } = render(<Loader />)
    const spinner = container.querySelector('.animate-spin')
    expect(spinner).toBeInTheDocument()
  })

  it('renders a container with centering classes', () => {
    const { container } = render(<Loader />)
    const wrapper = container.firstChild
    expect(wrapper).toHaveClass('flex', 'justify-center', 'items-center')
  })
})
