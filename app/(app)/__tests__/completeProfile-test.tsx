import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import CompleteProfile from '../completeProfile';
import { supabase } from '../../../src/utils/supabase';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Buffer } from 'buffer';
import * as ImagePicker from 'expo-image-picker';

jest.useFakeTimers();

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest
    .fn()
    .mockResolvedValue({ status: 'granted' }),
  launchImageLibraryAsync: jest.fn().mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file://some-path/image.jpg' }],
  }),
}));

(globalThis as any).Buffer = Buffer;

jest.mock('expo-file-system', () => ({
  documentDirectory: '/mock-dir/',
  readAsStringAsync: jest.fn().mockResolvedValue('aGVsbG8gd29ybGQ='),
  createDownloadResumable: jest.fn(() => ({
    downloadAsync: jest.fn().mockResolvedValue({
      uri: 'file://mock-downloaded.jpg',
    }),
  })),
  EncodingType: {
    Base64: 'base64',
  },
}));

jest.mock('../../../src/utils/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: {
          user: {
            id: 'user-id',
            email: 'test@example.com',
            user_metadata: { avatar_url: 'https://existing.avatar/url' },
            identities: [{ identity_data: { full_name: 'Test User' } }],
          },
        },
        error: null,
      }),
    },
    from: jest.fn(() => ({
      upsert: jest.fn().mockResolvedValue({ error: null }),
    })),
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn().mockResolvedValue({ data: {}, error: null }),
        getPublicUrl: jest.fn(() => ({
          data: { publicUrl: 'https://mocked.url/avatar.jpg' },
          error: null,
        })),
      })),
    },
  },
}));

describe('CompleteProfile', () => {
  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({ replace: jest.fn() });
  });

  it('renders with input and buttons', async () => {
    const { getByPlaceholderText, getByText } = render(<CompleteProfile />);
    expect(getByPlaceholderText('Nutzername')).toBeTruthy();
    expect(getByText('Profilbild ändern')).toBeTruthy();
    expect(getByText('Speichern!')).toBeTruthy();
  });

  it('updates profile name input', async () => {
    const { getByPlaceholderText } = render(<CompleteProfile />);
    const input = getByPlaceholderText('Nutzername');
    fireEvent.changeText(input, 'TestNutzer');
    expect(input.props.value).toBe('TestNutzer');
  });

  it('triggers image picker on button press', async () => {
    const { getByText } = render(<CompleteProfile />);

    await act(async () => {
      fireEvent.press(getByText('Profilbild ändern'));
    });

    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalled();
  });

  it('alerts when saving without username or image', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const { getByText } = render(<CompleteProfile />);
    await act(async () => {
      fireEvent.press(getByText('Speichern!'));
    });
    expect(alertSpy).toHaveBeenCalledWith('Bitte gib einen Nutzernamen ein.');
  });

  it('saves profile correctly', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        blob: () => Promise.resolve(new Blob(['binarydata'])),
        headers: new Headers(),
        redirected: false,
        statusText: 'OK',
        type: 'default',
        url: '',
        clone: () => this,
        body: null,
        bodyUsed: false,
        arrayBuffer: jest.fn(),
        formData: jest.fn(),
        json: jest.fn(),
        text: jest.fn(),
      } as unknown as Response),
    );

    const { getByPlaceholderText, getByText } = render(<CompleteProfile />);
    const input = getByPlaceholderText('Nutzername');

    fireEvent.changeText(input, 'NeuerName');

    await act(async () => {
      fireEvent.press(getByText('Profilbild ändern'));
    });

    await act(async () => {
      fireEvent.press(getByText('Speichern!'));
    });

    await waitFor(() => {
      expect(supabase.from).toHaveBeenCalledWith('profiles');
    });
  });
});
