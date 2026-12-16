import React, { useEffect } from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { ErrorBoundary } from '../components/ErrorBoundary';
import * as monitoring from '../utils/monitoring';

jest.mock('@sentry/react-native', () => ({ init: jest.fn(), captureException: jest.fn() }));

describe('ErrorBoundary', () => {
  it('reports once and remounts children on retry', async () => {
    const report = jest.spyOn(monitoring, 'captureError').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    let fail = true;
    const mounts = jest.fn();
    const Child = () => {
      if (fail) throw new Error('boom');
      useEffect(mounts, []);
      return <Text>ok</Text>;
    };

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<ErrorBoundary><Child /></ErrorBoundary>);
    });
    expect(report).toHaveBeenCalledTimes(1);

    fail = false;
    await act(async () => {
      tree.root.findByProps({ testID: 'error-retry' }).props.onPress();
    });
    expect(mounts).toHaveBeenCalledTimes(1);
  });
});

describe('scrubEvent', () => {
  it('removes PII from nested events', () => {
    const out = JSON.stringify(monitoring.scrubEvent({ message: 'a@b.co at 6.5244, 3.3792', user: { id: '1' } }));
    expect(out).toBe('{"message":"[email] at [coordinates]"}');
  });
});
