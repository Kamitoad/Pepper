import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import TodoForm from '../todoForm';
import { useLocalSearchParams } from 'expo-router';
import * as TodosService from '../../../../src/services/Todos';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const renderWithProviders = (ui: React.ReactElement) =>
  render(<SafeAreaProvider>{ui}</SafeAreaProvider>);

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => (
      <>{children}</>
    ),
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

jest.mock('@supabase/supabase-js', () => {
  const fakeClient = {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: {}, error: null }),
        }),
      }),
      update: jest.fn(),
      insert: jest.fn(),
      upsert: jest.fn(),
    }),
    storage: {
      from: () => ({
        upload: jest.fn(),
        getPublicUrl: () => ({
          data: { publicUrl: 'https://mock.url/avatar.jpg' },
          error: null,
        }),
      }),
    },
    auth: {
      signOut: jest.fn(),
      getUser: jest.fn().mockResolvedValue({
        data: { user: { id: 'x', email: 'y@example.com' } },
        error: null,
      }),
    },
  };
  return { createClient: () => fakeClient };
});

jest.mock('../../../../src/services/Todos', () => ({
  ...jest.requireActual('../../../../src/services/Todos'),
  createTask: jest.fn(),
  createHabit: jest.fn(),
}));

jest.mock('../../../../src/services/notifications', () => ({
  requestPermissions: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('../../../../src/services/Auth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: 'test-user-id',
      },
    },
  }),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn() }),
  useLocalSearchParams: jest.fn(),
}));

jest.spyOn(Alert, 'alert').mockImplementation(() => {});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('TodoForm', () => {
  describe('task creation', () => {
    it('creates task and shows SnackBar', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({
        activeTabParam: 'aufgabe',
      });
      (TodosService.createTask as jest.Mock).mockResolvedValue({
        todoId: 1,
        title: 'Testaufgabe',
        dueDate: new Date().toISOString(),
      });

      const { getByPlaceholderText, getByTestId, findByText } = render(
        <TodoForm />,
      );

      await act(async () => {
        fireEvent.changeText(getByPlaceholderText('Titel'), 'Testaufgabe');
        fireEvent.changeText(
          getByPlaceholderText('Beschreibung'),
          'Testbeschreibung',
        );
      });

      await act(async () => {
        fireEvent.press(getByTestId('submit-todo'));
      });

      await waitFor(() => {
        expect(TodosService.createTask).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Testaufgabe',
            description: 'Testbeschreibung',
            type: 'task',
            profile_id: 'test-user-id',
          }),
        );
      });

      expect(await findByText('Todo erfolgreich hinzugefügt!')).toBeTruthy();
    });

    test('shows error modal if title is empty', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({
        activeTabParam: 'aufgabe',
      });

      const { getByTestId, queryByTestId } = renderWithProviders(<TodoForm />);

      await act(async () => {
        fireEvent.press(getByTestId('submit-todo'));
      });

      await waitFor(() => {
        expect(queryByTestId('error-modal')).toBeTruthy();
        expect(TodosService.createTask).not.toHaveBeenCalled();
      });
    });

    test('shows error modal if createTask throws', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({
        activeTabParam: 'aufgabe',
      });
      (TodosService.createTask as jest.Mock).mockRejectedValue(
        new Error('Supabase down'),
      );

      const { getByPlaceholderText, getByTestId, queryByTestId } =
        renderWithProviders(<TodoForm />);

      await act(async () => {
        fireEvent.changeText(getByPlaceholderText('Titel'), 'Fehlerfall');
        fireEvent.changeText(
          getByPlaceholderText('Beschreibung'),
          'Beschreibung',
        );
      });

      await act(async () => {
        fireEvent.press(getByTestId('submit-todo'));
      });

      expect(TodosService.createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Fehlerfall',
          description: 'Beschreibung',
        }),
      );

      await waitFor(() => {
        expect(queryByTestId('error-modal')).toBeTruthy();
      });
    });
  });

  describe('habit creation', () => {
    test('creates a habit instead of task when habit tab is active', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({
        activeTabParam: 'habit',
      });

      (TodosService.createHabit as jest.Mock).mockResolvedValue({ todoId: 5 });

      const { getByPlaceholderText, getByTestId } = renderWithProviders(
        <TodoForm />,
      );

      await act(async () => {
        fireEvent.changeText(getByPlaceholderText('Titel'), 'Mein Habit');
        fireEvent.changeText(
          getByPlaceholderText('Beschreibung'),
          'Beschreibung',
        );
      });

      await act(async () => {
        fireEvent.press(getByTestId('submit-todo'));
      });

      await waitFor(() => {
        expect(TodosService.createHabit).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Mein Habit',
            type: 'habit',
          }),
        );
      });
    });
  });
});
