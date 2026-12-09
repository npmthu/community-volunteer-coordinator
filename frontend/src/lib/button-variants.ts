import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-full bg-primary font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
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
