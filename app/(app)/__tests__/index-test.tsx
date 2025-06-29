import { render, fireEvent, waitFor } from '@testing-library/react-native';
import Index from '../index';
import { useAuth } from '../../../src/services/Auth';
import { useRouter } from 'expo-router';

jest.mock('../../../src/utils/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({
            data: { visited_dashboard: true }, // oder false je nach Test
            error: null,
          }),
        })),
      })),
      update: jest.fn(() => ({
        eq: jest.fn().mockResolvedValue({ error: null }),
      })),
    })),
  },
}));

jest.mock('../../../src/services/Auth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
}));

jest.mock(
  '../../../src/assets/help/todo_overview_dashboardjpg.jpg',
  () => 'mocked-image',
);
jest.mock(
  '../../../src/assets/help/wochenplan_overview_dashboard.jpg',
  () => 'mocked-image',
);
jest.mock(
  '../../../src/assets/help/food_overview_dashboard.jpg',
  () => 'mocked-image',
);
jest.mock('../../../src/assets/bgLong.png', () => 'mocked-image');

describe('Index screen', () => {
  const mockPush = jest.fn();
  const mockNavigate = jest.fn();

  beforeEach(() => {
    (useAuth as jest.Mock).mockReturnValue({
      session: {
        user: { id: 'test-user-id' },
      },
    });

    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      navigate: mockNavigate,
    });

    jest.clearAllMocks();
  });

  test('renders all dashboard icons and navigates to correct screens', async () => {
    const { getByTestId } = render(<Index />);

    fireEvent.press(getByTestId('help-circle'));

    await waitFor(() => {
      expect(getByTestId('info-modal')).toBeTruthy();
    });

    fireEvent.press(getByTestId('dashboard-icon-todo'));
    expect(mockPush).toHaveBeenCalledWith('/todosAndHabits/todoRead');

    fireEvent.press(getByTestId('dashboard-icon-nutrition'));
    expect(mockPush).toHaveBeenCalledWith(
      '/nutritionPlanner/nutritionPlannerCreate',
    );

    fireEvent.press(getByTestId('dashboard-icon-game'));
    expect(mockPush).toHaveBeenCalledWith('/game/map');

    fireEvent.press(getByTestId('dashboard-icon-week'));
    expect(mockNavigate).toHaveBeenCalledWith('/calendar');

    fireEvent.press(getByTestId('dashboard-profile-button'));
    expect(mockPush).toHaveBeenCalledWith('/profile');
  });
});
