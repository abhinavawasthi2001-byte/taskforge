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
  // `colorBorder` is set here only, not in `sharedTokens` — it's a fixed
  // hex, and baking the same light-gray value into dark mode too would
  // make it nearly invisible against a dark background. Dark mode keeps
  // Ant Design's own computed dark border instead.
  token: { ...sharedTokens, colorBorder: THEME_TOKENS.colorBorder },
  components: componentOverrides,
};

export const darkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: sharedTokens,
  components: componentOverrides,
};
