import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-full bg-emerald-800 font-semibold text-white transition hover:bg-emerald-900',
  {
    variants: {
      size: {
        sm: 'px-4 py-2 text-sm',
        lg: 'px-6 py-3',
      },
    },
    defaultVariants: { size: 'sm' },
  },
);
