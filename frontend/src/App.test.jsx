import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import App from './App';

vi.mock('./services/api', () => ({
  default: {
    get: vi.fn().mockRejectedValue(new Error('Unauthenticated')),
    post: vi.fn(),
  },
}));

test('protected route redirects unauthenticated users to login', async () => {
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <App />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole('heading', { name: /sign in/i }),
  ).toBeInTheDocument();
});
