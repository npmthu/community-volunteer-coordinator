import { Slot } from '@radix-ui/react-slot';
import * as React from 'react';

import { cn } from '@/shared/utils/cn';
import { buttonVariants, type ButtonVariantProps } from './button.variants';

export interface LinkButtonProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement>, ButtonVariantProps {
  asChild?: boolean;
}

const LinkButton = React.forwardRef<HTMLAnchorElement, LinkButtonProps>(
  ({ className, variant = 'default', size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'a';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
LinkButton.displayName = 'LinkButton';

export { LinkButton };
