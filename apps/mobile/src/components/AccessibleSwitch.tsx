import React from 'react';
import { Switch, SwitchProps } from 'react-native';

interface AccessibleSwitchProps
  extends Omit<SwitchProps, 'accessibilityLabel' | 'accessibilityRole' | 'accessibilityState'> {
  label: string;
  hint?: string;
}

/**
 * Switch with the role, label and checked state announced for screen
 * readers (#1605). Every toggle in the app renders through this component.
 */
export function AccessibleSwitch({ label, hint, value, onValueChange, ...rest }: AccessibleSwitchProps) {
  return (
    <Switch
      {...rest}
      value={value}
      onValueChange={onValueChange}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: Boolean(value), disabled: rest.disabled ?? false }}
    />
  );
}
