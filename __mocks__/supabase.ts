export const supabase = {
  from: jest.fn((table: string) => {
    // Standardantwort für .select().eq().eq().single()
    const mockSelect = {
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn().mockResolvedValue({
              data: { amount: 100 },
              error: null,
            }),
          })),
          single: jest.fn().mockResolvedValue({
            data: { profile_name: 'Testname', avatar_url: 'https://url' },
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
    };

    return mockSelect;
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
};
