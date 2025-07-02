// app.config.ts
import 'dotenv/config'; // nutzt die vorhandene dotenv-Dependency
import type { ConfigPlugin } from '@expo/config-plugins';

/**
 * A custom Expo Config Plugin to inject environment variables
 * from .env into the Expo config extra field.
 */
const withEnv: ConfigPlugin = config => {
  // Füge deine .env-Keys hier hinzu
  config.extra = {
    ...config.extra,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY!,
  };

  return config;
};

export default withEnv;
