import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import Auth from '../pages/Auth';

const mockLogin = jest.fn(() => true);

jest.mock('context', () => ({
  useAuth: () => ({ login: mockLogin, bootstrapOwner: jest.fn(() => true) }),
  useStore: () => ({ data: { users: [{ id: 'u1' }] } }),
}));

describe('Auth', () => {
  beforeEach(() => {
    mockLogin.mockClear();
  });

  it('submits valid credentials', async () => {
    render(
      <MemoryRouter>
        <Auth />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'owner@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open register' }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('owner@example.com', 'secret123');
    });
  });
});
