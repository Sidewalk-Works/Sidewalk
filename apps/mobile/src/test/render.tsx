import React, { ReactElement } from 'react';
import { render, RenderAPI } from '@testing-library/react-native';

// Shared React Native Testing Library setup (#1651). Suites import these
// helpers instead of calling the library directly, so wrappers and queries
// stay consistent across component tests.

export interface RenderMobileOptions {
  /** Wraps the element under test, e.g. with providers. */
  wrap?: (ui: ReactElement) => ReactElement;
}

/** Renders `ui` with the shared wrapper so every suite sees the same tree shape. */
export function renderMobile(ui: ReactElement, options: RenderMobileOptions = {}): RenderAPI {
  return render(options.wrap ? options.wrap(ui) : ui);
}

/** Query shortcut used by component suites for labelled elements. */
export function labelled(api: RenderAPI, label: string) {
  return api.getByLabelText(label);
}
