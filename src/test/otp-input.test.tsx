import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OtpInput } from '@/components/forms/OtpInput';

function Harness({ onComplete }: { onComplete?: (v: string) => void }) {
  const [v, setV] = useState('');
  return (
    <>
      <OtpInput value={v} onChange={setV} onComplete={onComplete} />
      <output data-testid="value">{v}</output>
    </>
  );
}

describe('OtpInput', () => {
  it('auto-advances, supports paste and Backspace across boxes', async () => {
    const done = vi.fn();
    const user = userEvent.setup();
    render(<Harness onComplete={done} />);
    const boxes = screen.getAllByRole('textbox');
    expect(boxes).toHaveLength(6);

    await user.click(boxes[0]!);
    await user.keyboard('12');
    expect(screen.getByTestId('value')).toHaveTextContent('12');
    expect(boxes[2]).toHaveFocus();

    await user.keyboard('{Backspace}');
    expect(screen.getByTestId('value')).toHaveTextContent(/^1$/);
    expect(boxes[1]).toHaveFocus();

    fireEvent.paste(boxes[0]!, { clipboardData: { getData: () => '98 76-54' } });
    expect(screen.getByTestId('value')).toHaveTextContent('987654');
    expect(done).toHaveBeenCalledWith('987654');
  });
});
