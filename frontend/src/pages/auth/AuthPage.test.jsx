import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import AuthPage from './AuthPage';
import { AuthProvider } from '../../context/AuthContext';

vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn().mockRejectedValue(new Error('Unauthenticated')),
    post: vi.fn(),
  },
}));

test('shows password strength validation on registration', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <AuthProvider>
        <AuthPage mode="register" />
      </AuthProvider>
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText(/full name/i), 'Test Employee');
  await user.type(screen.getByLabelText(/email address/i), 'test@example.com');
  await user.type(screen.getByLabelText(/^password$/i), 'short');
  await user.click(screen.getByRole('button', { name: /create account/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8/i);
});
