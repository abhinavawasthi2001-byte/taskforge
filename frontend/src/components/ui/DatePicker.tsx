'use client';

import { DatePicker as AntDatePicker, type DatePickerProps as AntDatePickerProps } from 'antd';
import type { Dayjs } from 'dayjs';

/**
 * `DatePickerProps` defaults its `IsMultiple` type param to `boolean` (both
 * single and multi-select), which antd's own JSX usage narrows via
 * contextual inference but a plain function-parameter annotation can't —
 * pinned to `false` here since nothing in the app passes `multiple`.
 */
export type DatePickerProps = AntDatePickerProps<Dayjs, false>;

/** Thin wrapper around antd's DatePicker — see `components/ui/` doc comment in frontend/CLAUDE.md. */
export function DatePicker(props: DatePickerProps) {
  return <AntDatePicker {...props} />;
}
