import * as React from 'react';

import { Button, type ButtonProps } from './Button';

export type ActionButtonProps = Omit<ButtonProps, 'asChild'>;

const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ type = 'button', variant = 'default', ...props }, ref) => {
    return <Button ref={ref} type={type} variant={variant} {...props} />;
  },
);
ActionButton.displayName = 'ActionButton';

export { ActionButton };
