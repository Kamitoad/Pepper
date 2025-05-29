import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import TodoForm from '../todoForm';
import { useLocalSearchParams } from 'expo-router';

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
  useLocalSearchParams: jest.fn(() => ({
    activeTabParam: 'aufgabe',
  })),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn() }),
  useLocalSearchParams: jest.fn(() => ({
    activeTabParam: 'habit',
  })),
}));

jest.spyOn(Alert, 'alert').mockImplementation(() => {});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('TodoForm', () => {
  describe('task creation', () => {
    test('handleCreateTodo calls createTask with correct data and shows success alert', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({
        activeTabParam: 'aufgabe',
      });

      const mockCreateTask = require('../../../../src/services/Todos').createTask;
      mockCreateTask.mockResolvedValue({
        todoId: 1,
        title: 'Testaufgabe',
        dueDate: new Date().toISOString(),
      });

      const { getByTestId, getByPlaceholderText } = render(<TodoForm />);

      await act(async () => {
        fireEvent.changeText(getByPlaceholderText('Titel'), 'Testaufgabe');
        fireEvent.changeText(getByPlaceholderText('Beschreibung'), 'Testbeschreibung');
      });

      await waitFor(() => {
        expect(getByPlaceholderText('Titel').props.value).toBe('Testaufgabe');
      });

      // Submit form
      await act(async () => {
        fireEvent.press(getByTestId('submit-todo'));
      });

      // Assert task creation and success alert
      await waitFor(() => {
        expect(mockCreateTask).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Testaufgabe',
            description: 'Testbeschreibung',
            type: 'task',
            profile_id: 'test-user-id',
          }),
        );

        expect(Alert.alert).toHaveBeenCalledWith(
          'Erfolg',
          'Aufgabe wurde gespeichert!',
          [
            expect.objectContaining({
              text: 'OK',
              onPress: expect.any(Function),
            }),
          ],
        );
      });
    });

    test('shows error alert if title is empty', async () => {
      const mockCreateTask = require('../../../../src/services/Todos').createTask;

      const { getByTestId } = render(<TodoForm />);

      await act(async () => {
        fireEvent.press(getByTestId('submit-todo'));
      });

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Fehler', 'Bitte gebe einen Titel ein.');
        expect(mockCreateTask).not.toHaveBeenCalled();
      });
    });

    test('shows error alert if createTask throws', async () => {
      const mockCreateTask = require('../../../../src/services/Todos').createTask;
      mockCreateTask.mockRejectedValue(new Error('Supabase down'));

      const { getByPlaceholderText, getByTestId } = render(<TodoForm />);

      await act(async () => {
        fireEvent.changeText(getByPlaceholderText('Titel'), 'Fehlerfall');
        fireEvent.changeText(getByPlaceholderText('Beschreibung'), 'Beschreibung');
      });

      await act(async () => {
        fireEvent.press(getByTestId('submit-todo'));
      });

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Fehler beim Speichern.');
      });
    });
  });

  describe('habit creation', () => {
    test('creates a habit instead of task when habit tab is active', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({
        activeTabParam: 'habit',
      });

      const mockCreateHabit = require('../../../../src/services/Todos').createHabit;
      mockCreateHabit.mockResolvedValue({ todoId: 5 });

      const { getByPlaceholderText, getByTestId } = render(<TodoForm />);

      await act(async () => {
        fireEvent.changeText(getByPlaceholderText('Titel'), 'Mein Habit');
        fireEvent.changeText(getByPlaceholderText('Beschreibung'), 'Beschreibung');
      });

      await act(async () => {
        fireEvent.press(getByTestId('submit-todo'));
      });

      await waitFor(() => {
        expect(mockCreateHabit).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Mein Habit',
            type: 'habit',
          }),
        );
      });
    });
  });
});
