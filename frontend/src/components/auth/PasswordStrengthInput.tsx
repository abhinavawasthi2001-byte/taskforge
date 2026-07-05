'use client';

import { Flex, Typography } from 'antd';
import { Check, X } from 'lucide-react';

import { PasswordInput, type PasswordInputProps } from '@/components/ui/PasswordInput';
import { PASSWORD_RULES } from '@/validators/auth.schemas';

const STRENGTH_COLORS = [
  'var(--tf-color-danger)',
  'var(--tf-color-danger)',
  'var(--tf-color-warning)',
  'var(--tf-color-warning)',
  'var(--tf-color-success)',
];

interface PasswordStrengthInputProps extends PasswordInputProps {
  /** Current field value — required so the checklist updates while typing. */
  value?: string;
}

/**
 * PasswordInput plus a live policy checklist and strength bar that
 * update on every keystroke. Used for "create a password" fields
 * (register, reset, change); plain PasswordInput remains right for
 * "enter your password" fields.
 */
export function PasswordStrengthInput({ value = '', ...inputProps }: PasswordStrengthInputProps) {
  const passedRules = PASSWORD_RULES.filter((rule) => rule.test(value));
  const strength = passedRules.length;
  const strengthColor = STRENGTH_COLORS[Math.max(0, strength - 1)];

  return (
    <Flex vertical gap={8}>
      <PasswordInput value={value} {...inputProps} />

      {value.length > 0 && (
        <>
          <Flex gap={4}>
            {PASSWORD_RULES.map((rule, index) => (
              <div
                key={rule.id}
                style={{
                  height: 4,
                  flex: 1,
                  borderRadius: 'var(--tf-radius-pill)',
                  background: index < strength ? strengthColor : 'var(--tf-color-border)',
                  transition: 'background var(--tf-transition-fast)',
                }}
              />
            ))}
          </Flex>

          <Flex vertical gap={2}>
            {PASSWORD_RULES.map((rule) => {
              const passed = rule.test(value);
              return (
                <Flex key={rule.id} align="center" gap={6}>
                  {passed ? (
                    <Check size={12} style={{ color: 'var(--tf-color-success)' }} />
                  ) : (
                    <X size={12} style={{ color: 'var(--tf-color-text-tertiary)' }} />
                  )}
                  <Typography.Text
                    style={{
                      fontSize: 12,
                      color: passed ? 'var(--tf-color-success)' : 'var(--tf-color-text-secondary)',
                    }}
                  >
                    {rule.label}
                  </Typography.Text>
                </Flex>
              );
            })}
          </Flex>
        </>
      )}
    </Flex>
  );
}
