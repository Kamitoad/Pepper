import 'dotenv/config';
import type { ConfigPlugin } from '@expo/config-plugins';

const withEnv: ConfigPlugin = config => {
  config.extra = {
    ...config.extra,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY!,
  };
  return config;
};

export default withEnv;
