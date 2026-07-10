import { theme, type ThemeConfig } from 'antd';

import { componentOverrides } from '@/theme/componentOverrides.config';
import { THEME_TOKENS } from '@/theme/tokens.constants';

const sharedTokens: ThemeConfig['token'] = {
  colorPrimary: THEME_TOKENS.colorPrimary,
  colorError: THEME_TOKENS.colorDanger,
  borderRadius: THEME_TOKENS.borderRadius,
  fontFamily: THEME_TOKENS.fontFamily,
  // Zeroes the resting/active box-shadow ring Ant Design draws under Buttons
  // and around focused Input/Select/DatePicker/InputNumber fields alike —
  // both derive their shadow width from this one seed token.
  controlOutlineWidth: 0,
};

export const lightTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: sharedTokens,
  components: componentOverrides,
};

export const darkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: sharedTokens,
  components: componentOverrides,
};
