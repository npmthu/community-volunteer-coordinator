import { cva, type VariantProps } from 'class-variance-authority';
import './button.css';

export const buttonVariants = cva('cvc-btn', {
  variants: {
    variant: {
      default: 'cvc-btn--default',
      destructive: 'cvc-btn--destructive',
      outline: 'cvc-btn--outline',
      secondary: 'cvc-btn--secondary',
      ghost: 'cvc-btn--ghost',
      link: 'cvc-btn--link',
    },
    size: {
      default: 'cvc-btn--size-default',
      sm: 'cvc-btn--size-sm',
      lg: 'cvc-btn--size-lg',
      pill: 'cvc-btn--size-pill',
      icon: 'cvc-btn--size-icon',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
