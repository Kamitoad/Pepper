import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CalendarPage from '../../../../app/(app)/(calendar)/calendar';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WeekplannerService from '../../../../src/services/weekplanner';
import { refreshAccessToken } from '../../../../src/components/GoogleAuth';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';

const mockRouterPush = jest.fn();

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const SafeAreaContext = React.createContext({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  });
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => (
      <SafeAreaContext.Provider
        value={{ top: 0, bottom: 0, left: 0, right: 0 }}
      >
        {children}
      </SafeAreaContext.Provider>
    ),
    SafeAreaConsumer: SafeAreaContext.Consumer,
    SafeAreaInsetsContext: SafeAreaContext,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    initialWindowMetrics: {
      insets: { top: 0, bottom: 0, left: 0, right: 0 },
      frame: { x: 0, y: 0, width: 0, height: 0 },
    },
  };
});

jest.mock('expo-router', () => {
  const actual = jest.requireActual('expo-router');
  return {
    ...actual,
    useRouter: jest.fn(),
    useLocalSearchParams: jest.fn(),
    useFocusEffect: jest.fn(cb => {
      const cleanup = cb();
      if (typeof cleanup === 'function') return cleanup;
    }),
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => 'mock-token'),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
}));

jest.mock('../../../../src/utils/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: jest.fn(),
    },
  },
}));

jest.mock('../../../../src/components/CustomImageBackground', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
}));

jest.mock('../../../../src/services/weekplanner', () => ({
  getWeeklyPlan: jest.fn(),
  saveWeeklyPlan: jest.fn(),
  generateWeeklyPlan: jest.fn(),
  editWeeklyPlan: jest.fn(),
}));

jest.mock('../../../../src/components/GoogleAuth', () => ({
  refreshAccessToken: jest.fn(),
}));

const renderWithProviders = (ui: React.ReactElement) =>
  render(
    <PaperProvider>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        {ui}
      </SafeAreaProvider>
    </PaperProvider>,
  );

describe('CalendarPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockRouterPush });
  });

  it('shows loading screen when weeklyPlan not loaded', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('mock-token');
    (WeekplannerService.getWeeklyPlan as jest.Mock).mockResolvedValue(null);
    (refreshAccessToken as jest.Mock).mockResolvedValue(undefined);

    const { getByTestId } = renderWithProviders(<CalendarPage />);

    await waitFor(() => {
      expect(getByTestId('loading-indicator')).toBeTruthy();
    });
  });

  it('shows loaded week plan', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('mock-token');
    (WeekplannerService.getWeeklyPlan as jest.Mock).mockResolvedValue({
      '10.06.2025': [
        {
          title: 'Test Task',
          start: new Date().toISOString(),
          duration: '30min',
          type: 'task',
          instanceId: 1,
        },
      ],
    });
    (refreshAccessToken as jest.Mock).mockResolvedValue(undefined);
    const { findByText } = renderWithProviders(<CalendarPage />);
    expect(await findByText('Test Task')).toBeTruthy();
  });

  it('shows error modal when token is missing', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (refreshAccessToken as jest.Mock).mockResolvedValue(undefined);

    const { findByText } = renderWithProviders(<CalendarPage />);
    expect(await findByText('Bitte erst mit Google einloggen.')).toBeTruthy();
  });

  it('pressing "Erstellen" button, navigates to creation', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('mock-token');
    (WeekplannerService.getWeeklyPlan as jest.Mock).mockResolvedValue(null);
    (refreshAccessToken as jest.Mock).mockResolvedValue(undefined);

    const { findByText } = renderWithProviders(<CalendarPage />);
    const erstellenButton = await findByText('Erstellen');
    fireEvent.press(erstellenButton);

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/createWeekplan',
      params: { refresh: '1', prompt: undefined },
    });
  });

  it('pressing "Bearbeiten" button, navigates to editing', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('mock-token');
    (WeekplannerService.getWeeklyPlan as jest.Mock).mockResolvedValue({
      Monday: [
        {
          title: 'Test Task',
          start: new Date().toISOString(),
          end: new Date().toISOString(),
        },
      ],
    });
    (refreshAccessToken as jest.Mock).mockResolvedValue(undefined);

    const { findByText } = renderWithProviders(<CalendarPage />);
    const bearbeitenButton = await findByText('Bearbeiten');
    fireEvent.press(bearbeitenButton);

    expect(await findByText(/was möchtest du ändern/i)).toBeTruthy();
  });
});
