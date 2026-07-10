import type { ThemeConfig } from 'antd';

import { THEME_TOKENS } from '@/theme/tokens.constants';

/**
 * Per-component token overrides, shared by both the light and dark theme
 * configs. Adjusting how one Ant Design component looks app-wide (e.g.
 * Button corner radius) happens here instead of via className overrides
 * scattered across feature code.
 */
export const componentOverrides: ThemeConfig['components'] = {
  Button: {
    borderRadius: THEME_TOKENS.borderRadius,
    controlHeight: 38,
  },
  Input: {
    borderRadius: THEME_TOKENS.borderRadius,
    controlHeight: 38,
  },
  Select: {
    borderRadius: THEME_TOKENS.borderRadius,
    controlHeight: 38,
  },
  DatePicker: {
    borderRadius: THEME_TOKENS.borderRadius,
    controlHeight: 38,
  },
  InputNumber: {
    borderRadius: THEME_TOKENS.borderRadius,
    controlHeight: 38,
  },
  Card: {
    borderRadiusLG: THEME_TOKENS.cardBorderRadius,
  },
  Modal: {
    borderRadiusLG: THEME_TOKENS.modalBorderRadius,
  },
  Layout: {
    // Header/Sider/Content/Footer backgrounds are styled directly via our
    // CSS variables (`--tf-color-bg-surface` etc.) in Navbar/Sidebar/
    // Footer/DashboardLayout, not through these tokens — antd hardcodes
    // `headerBg`/`siderBg` to a fixed navy regardless of light/dark
    // algorithm, which doesn't match this design. Make them transparent
    // so nothing paints behind our own background.
    headerBg: 'transparent',
    siderBg: 'transparent',
    bodyBg: 'transparent',
    footerBg: 'transparent',
  },
  Menu: {
    // Solid filled "pill" for the active nav item, in both themes, instead
    // of antd's default light-tint + left-border indicator.
    itemSelectedBg: THEME_TOKENS.colorPrimary,
    itemSelectedColor: '#ffffff',
    itemHoverColor: THEME_TOKENS.colorPrimary,
    itemBorderRadius: THEME_TOKENS.borderRadius,
    itemMarginInline: 12,
    iconSize: 16,
  },
  Form: {
    // Field-to-field spacing is controlled by the `gap` on the Flex/div
    // wrapping each form's fields (our design system's spacing scale),
    // not by Form.Item's own margin — leaving both set stacks two
    // independent gaps and produces uneven vertical rhythm.
    itemMarginBottom: 0,
  },
};
