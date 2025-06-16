import { render, fireEvent, waitFor } from '@testing-library/react-native';
import Questionnaire from '../questionaire';
import { submitQuestionnaire } from '../../../src/services/questionaire';
import { useRouter } from 'expo-router';
import { supabase } from '../../../src/utils/supabase';

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
}));

jest.mock('../../../src/services/Auth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: 'test-user-id',
      },
    },
  }),
}));

jest.mock('../../../src/services/questionaire', () => ({
  submitQuestionnaire: jest.fn(),
}));

jest.mock('../../../src/utils/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockResolvedValue({
        data: [
          {
            questionId: 1,
            question: 'Frage 1?',
            type: 'singleChoice',
            questions_choice: [{ choice1: 'A', choice2: 'B', choice3: 'C' }],
          },
          {
            questionId: 2,
            question: 'Frage 2?',
            type: 'singleChoice',
            questions_choice: [{ choice1: 'X', choice2: 'Y', choice3: 'Z' }],
          },
          {
            questionId: 3,
            question: 'Warum willst du mitmachen?',
            type: 'text',
            questions_choice: null,
          },
        ],
        error: null,
      }),
      update: jest.fn(() => ({
        eq: jest.fn().mockResolvedValue({ error: null }),
      })),
    })),
  },
}));

describe('Questionnaire', () => {
  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({
      replace: jest.fn(),
    });
  });

  it('submits questionnaire and navigates to homepage on success (1 Frage)', async () => {
    const mockReplace = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ replace: mockReplace });

    (supabase.from as jest.Mock).mockImplementationOnce(() => ({
      select: jest.fn().mockResolvedValue({
        data: [
          {
            questionId: 1,
            question: 'Frage 1?',
            type: 'singleChoice',
            questions_choice: [{ choice1: 'A', choice2: 'B', choice3: 'C' }],
          },
        ],
        error: null,
      }),
      update: jest.fn(() => ({
        eq: jest.fn().mockResolvedValue({ error: null }),
      })),
    }));

    const { getByText } = render(<Questionnaire />);

    await waitFor(() => {
      expect(getByText('Frage 1?')).toBeTruthy();
    });

    fireEvent.press(getByText('A'));
    fireEvent.press(getByText('Weiter'));

    await waitFor(() => {
      expect(submitQuestionnaire).toHaveBeenCalledWith(
        { '1': 'A' },
        expect.any(Array),
        'test-user-id',
      );
      expect(
        getByText('🎉 Erfolgreich! Deine Antworten wurden gespeichert.'),
      ).toBeTruthy();
    });

    fireEvent.press(getByText('Zur Startseite'));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('navigates back to previous question when "Zurück" is pressed', async () => {
    const { getByText } = render(<Questionnaire />);

    await waitFor(() => {
      expect(getByText('Frage 1?')).toBeTruthy();
    });

    fireEvent.press(getByText('B'));
    fireEvent.press(getByText('Weiter'));

    await waitFor(() => {
      expect(getByText('Frage 2?')).toBeTruthy();
    });

    fireEvent.press(getByText('Zurück'));

    await waitFor(() => {
      expect(getByText('Frage 1?')).toBeTruthy();
    });
  });

  it('handles text input questions and submits correctly', async () => {
    const mockReplace = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ replace: mockReplace });

    const { getByText, getByPlaceholderText } = render(<Questionnaire />);

    await waitFor(() => {
      expect(getByText('Frage 1?')).toBeTruthy();
    });
    fireEvent.press(getByText('A'));
    fireEvent.press(getByText('Weiter'));

    await waitFor(() => {
      expect(getByText('Frage 2?')).toBeTruthy();
    });
    fireEvent.press(getByText('Y'));
    fireEvent.press(getByText('Weiter'));

    await waitFor(() => {
      expect(getByText('Warum willst du mitmachen?')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Deine Antwort'),
      'Weil ich motiviert bin',
    );
    fireEvent.press(getByText('Weiter'));

    await waitFor(() => {
      expect(submitQuestionnaire).toHaveBeenCalledWith(
        {
          '1': 'A',
          '2': 'Y',
          '3': 'Weil ich motiviert bin',
        },
        expect.any(Array),
        'test-user-id',
      );
      expect(
        getByText('🎉 Erfolgreich! Deine Antworten wurden gespeichert.'),
      ).toBeTruthy();
    });

    fireEvent.press(getByText('Zur Startseite'));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
