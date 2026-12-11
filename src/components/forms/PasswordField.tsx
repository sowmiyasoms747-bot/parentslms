import { Check, Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';

export const PASSWORD_RULES = [
  { id: 'len', label: '8+ characters', test: (v: string) => v.length >= 8 },
  { id: 'num', label: 'A number', test: (v: string) => /\d/.test(v) },
  { id: 'cap', label: 'A capital letter', test: (v: string) => /[A-Z]/.test(v) },
];

export const PasswordField = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { showRules?: boolean; currentValue?: string }
>(({ showRules, currentValue = '', className, ...props }, ref) => {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="relative">
        <Input ref={ref} type={show ? 'text' : 'password'} className={cn('pr-16', className)} {...props} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
          className="absolute right-1.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-[7px] px-2 py-1 text-[12px] font-semibold text-primary hover:bg-info-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      {showRules && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Password rules">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(currentValue);
            return (
              <li
                key={r.id}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold',
                  ok ? 'bg-success-bg text-success' : 'bg-neutral-bg text-neutral',
                )}
              >
                {ok ? (
                  <Check aria-hidden className="h-3 w-3" strokeWidth={3} />
                ) : (
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
                )}
                {r.label}
                <span className="sr-only">{ok ? ' (met)' : ' (not met)'}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
});
PasswordField.displayName = 'PasswordField';
