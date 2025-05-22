import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

jest.mock('../../../../src/services/Todos', () => ({
  ...jest.requireActual('../../../../src/services/Todos'),
  createTask: jest.fn(), // <--- mock the real supabase call
  createHabit: jest.fn(),
}));

jest.mock('../../../../src/services/notifications', () => ({
  requestPermissions: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('expo-router', () => {
  return {
    useRouter: () => ({ back: jest.fn() }),
    useLocalSearchParams: jest.fn(() => ({})), // keine Keys
  };
});


jest.spyOn(Alert, 'alert').mockImplementation(() => {});

test('handleCreateTodo calls createTask with correct data and shows success alert', async () => {
  const mockCreateTask = require('../../../../src/services/Todos').createTask;
  mockCreateTask.mockResolvedValue({
    todoId: 1,
    title: 'Testaufgabe',
    dueDate: new Date().toISOString(),
  });

  // @ts-ignore
  const { getByTestId, getByPlaceholderText, debug } = render(<todoForm />);
  debug(); // Zeigt dir den ganzen JSX-Baum in der Testausgabe
  console.log('test params:', useLocalSearchParams());


  // Eingabefelder ausfüllen
  fireEvent.changeText(getByTestId('title-input'), 'Testaufgabe');
  fireEvent.changeText(
    getByPlaceholderText('Beschreibung'),
    'Testbeschreibung',
  );

  // Absenden
  fireEvent.press(getByTestId('submit-todo'));

  // Erwartung: createTask wurde aufgerufen mit diesen Werten:
  await waitFor(() => {
    expect(mockCreateTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Testaufgabe',
        description: 'Testbeschreibung',
        type: 'task',
        profileId: 'test-user-id',
      }),
    );

    expect(Alert.alert).toHaveBeenCalledWith(
      'Erfolg',
      'Aufgabe wurde gespeichert!',
      expect.any(Array),
    );
  });
});
