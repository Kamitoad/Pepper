import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CalendarPage from '../../../../app/(app)/(calendar)/calendar';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WeekplannerService from '../../../../src/services/weekplanner';
import { refreshAccessToken } from '../../../../src/components/GoogleAuth';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';

const mockRouterPush = jest.fn();

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => (
      <>{children}</>
    ),
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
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
  render(<SafeAreaProvider initialMetrics={initialWindowMetrics}>{ui}</SafeAreaProvider>);



const renderCalendar = () =>
  render(
    <SafeAreaProvider>
      <CalendarPage />
    </SafeAreaProvider>
  );

describe('CalendarPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockRouterPush });
  });

  it('zeigt Ladescreen, wenn weeklyPlan noch nicht geladen ist', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('mock-token');
    (WeekplannerService.getWeeklyPlan as jest.Mock).mockResolvedValue(null);
    (refreshAccessToken as jest.Mock).mockResolvedValue(undefined);

    const { getByTestId } = renderWithProviders(<CalendarPage />);

    await waitFor(() => {
      expect(getByTestId('loading-indicator')).toBeTruthy();
    });
  });

  it('zeigt geladenen Plan an', async () => {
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

    const { findByText } = renderCalendar();
    expect(await findByText('Test Task')).toBeTruthy();
  });

  it('zeigt Fehlermeldung, wenn Token fehlt', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (refreshAccessToken as jest.Mock).mockResolvedValue(undefined);

    const { findByText } = renderCalendar();
    expect(await findByText(/bitte erst mit google einloggen/i)).toBeTruthy();
  });

  it('klick auf Erstellen navigiert zur Erstellung', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('mock-token');
    (WeekplannerService.getWeeklyPlan as jest.Mock).mockResolvedValue(null);
    (refreshAccessToken as jest.Mock).mockResolvedValue(undefined);

    const { findByText } = renderCalendar();
    const erstellenButton = await findByText('Erstellen');
    fireEvent.press(erstellenButton);

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/createWeekplan',
      params: { refresh: '1', prompt: undefined },
    });
  });

  it('klick auf Bearbeiten aktiviert Bearbeitungsmodus', async () => {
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

    const { findByText } = renderCalendar();
    const bearbeitenButton = await findByText('Bearbeiten');
    fireEvent.press(bearbeitenButton);

    expect(await findByText(/was möchtest du ändern/i)).toBeTruthy();
  });
});
