import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import AntiHalfAwake from '../AntiHalfAwake';

jest.useFakeTimers();

describe('AntiHalfAwake countdown', () => {
  it('shows initial countdown value', async () => {
    const onComplete = jest.fn();
    const view = await render(
      <AntiHalfAwake duration={15} onComplete={onComplete} />,
    );

    expect(view.getByText('15')).toBeTruthy();
  });

  it('decrements countdown every second', async () => {
    const onComplete = jest.fn();
    const view = await render(
      <AntiHalfAwake duration={15} onComplete={onComplete} />,
    );

    expect(view.getByText('15')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    expect(view.getByText('14')).toBeTruthy();
    expect(view.queryByText('15')).toBeNull();

    await act(async () => {
      jest.advanceTimersByTime(3000);
    });

    expect(view.getByText('11')).toBeTruthy();
  });

  it('calls onComplete when countdown reaches 0', async () => {
    const onComplete = jest.fn();
    await render(
      <AntiHalfAwake duration={15} onComplete={onComplete} />,
    );

    expect(onComplete).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(15000);
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does not call onComplete before countdown reaches 0', async () => {
    const onComplete = jest.fn();
    await render(
      <AntiHalfAwake duration={15} onComplete={onComplete} />,
    );

    await act(async () => {
      jest.advanceTimersByTime(14000);
    });

    expect(onComplete).not.toHaveBeenCalled();
  });
});
