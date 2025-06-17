import { act, render, fireEvent, waitFor } from '@testing-library/react-native';
import Profile from '../profile';
import { useRouter } from 'expo-router';
import { supabase } from '../../../src/utils/supabase';
import { useFocusEffect } from '@react-navigation/native';

jest.useFakeTimers();

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
  useFocusEffect: jest.fn(),
}));

jest.mock('../../../src/utils/supabase', () => {
  return {
    supabase: {
      from: jest.fn((table: string) => {
        console.log('MOCK FROM CALLED FOR:', table);

        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn().mockResolvedValue({
                  data: { amount: 100 },
                  error: null,
                }),
              })),
              single: jest.fn().mockResolvedValue({
                data: {
                  profile_name: 'Testname',
                  avatar_url: 'https://url',
                },
                error: null,
              }),
            })),
          })),
          update: jest.fn(() => ({
            eq: jest.fn().mockResolvedValue({ error: null }),
          })),
          insert: jest.fn(() => ({
            single: jest.fn().mockResolvedValue({ data: {}, error: null }),
          })),
          upsert: jest.fn().mockResolvedValue({ error: null }),
        };
      }),
      storage: {
        from: jest.fn(() => ({
          upload: jest.fn().mockResolvedValue({ data: {}, error: null }),
          getPublicUrl: jest.fn(() => ({
            data: { publicUrl: 'https://mocked.url/avatar.jpg' },
            error: null,
          })),
        })),
      },
      auth: {
        signOut: jest.fn(),
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: 'test-user-id', email: 'test@example.com' } },
          error: null,
        }),
      },
    },
  };
});

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest
    .fn()
    .mockResolvedValue({ status: 'granted' }),
  launchImageLibraryAsync: jest.fn().mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file://some-path/image.jpg' }],
  }),
}));

jest.mock('expo-file-system', () => ({
  documentDirectory: '/mock-dir/',
  createDownloadResumable: jest.fn(() => ({
    downloadAsync: jest
      .fn()
      .mockResolvedValue({ uri: 'file://mock-downloaded.jpg' }),
  })),
}));

jest.mock('../../../src/services/Auth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: 'test-user-id',
        email: 'test@example.com',
        identities: [{ identity_data: { full_name: 'Test User' } }],
      },
    },
  }),
}));

describe('Questionnaire', () => {
  it('shows loading screen initially', async () => {
    const { getByTestId } = render(<Profile />);
    expect(getByTestId('loading-indicator')).toBeTruthy(); // ← vorausgesetzt LoadingScreen hat testID
  });

  it('fetches profile name and avatar on mount', async () => {
    (useRouter as jest.Mock).mockReturnValue({ replace: jest.fn() });

    const { findByText } = render(<Profile />);

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(await findByText('Testname')).toBeTruthy();
  });

  /*
  it('uploads image after picking from gallery', async () => {
    const { getByRole, getByLabelText, getByText, getByTestId } = render(<Profile />);

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    // Simuliere "Edit Mode" aktivieren  Bildauswahl
    await waitFor(() => expect(getByTestId('edit-button')).toBeTruthy());

    fireEvent.press(getByTestId('edit-button'));

    await waitFor(() => {
      expect(supabase.storage.from).toHaveBeenCalled();
    });
  });
  */

  it('uploads image after picking from gallery', async () => {
    const { getByTestId, getByRole } = render(<Profile />);

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    // Edit-Modus aktivieren
    await waitFor(() => expect(getByTestId('edit-button')).toBeTruthy());
    fireEvent.press(getByTestId('edit-button'));

    // Avatar Button klicken
    fireEvent.press(getByTestId('pick-image-button'));


    // Jetzt sollte der Upload passiert sein
    await waitFor(() => {
      expect(
        require('../../../src/utils/supabase').supabase.storage.from
      ).toHaveBeenCalledWith('avatars');
    });
  });

  it('saves name change and exits edit mode on blur', async () => {
    (supabase.from as jest.Mock).mockReturnValue({
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({ error: null }),
      }),
    });

    const { getByText, getByDisplayValue } = render(<Profile />);

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    fireEvent.press(getByText('Profil')); // aktiviert Edit-Modus z.B. per ContextBarButton

    const input = getByDisplayValue('Testname');
    fireEvent.changeText(input, 'Neuer Name');
    fireEvent(input, 'blur');

    await waitFor(() => {
      expect(supabase.from).toHaveBeenCalledWith('profiles');
      expect(getByText('Neuer Name')).toBeTruthy();
    });
  });

  it('calls supabase.auth.signOut on logout', async () => {
    const { getByText } = render(<Profile />);

    act(() => {
      jest.advanceTimersByTime(5000); // 🕒 Triggert das setTimeout (loading=false)
    });

    fireEvent.press(getByText('Logout'));

    await waitFor(() => {
      expect(supabase.auth.signOut).toHaveBeenCalled();
    });
  });

  it('resets questionnaire and navigates to /questionaire', async () => {
    const replaceMock = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ replace: replaceMock });

    (supabase.from as jest.Mock).mockReturnValue({
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({ error: null }),
      }),
    });

    const { getByText } = render(<Profile />);
    fireEvent.press(getByText('Kennenlernbogen ändern'));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/questionaire');
    });
  });
});
