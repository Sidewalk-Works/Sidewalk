import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { PushOptOutDialog } from '../components/PushOptOutDialog';

describe('PushOptOutDialog', () => {
  it.each([
    [true, 1, 0],
    [false, 0, 1],
  ])('confirms the right action when opted out is %s', async (optedOut, optIns, optOuts) => {
    const onConfirmOptIn = jest.fn();
    const onConfirmOptOut = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <PushOptOutDialog
          visible
          isCurrentlyOptedOut={optedOut}
          onConfirmOptOut={onConfirmOptOut}
          onConfirmOptIn={onConfirmOptIn}
          onCancel={jest.fn()}
        />,
      );
    });

    await act(async () => {
      tree.root.findAllByProps({ testID: 'push-opt-confirm' })[0]!.props.onPress();
    });

    expect(onConfirmOptIn).toHaveBeenCalledTimes(optIns);
    expect(onConfirmOptOut).toHaveBeenCalledTimes(optOuts);
  });
});
