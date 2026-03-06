import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={`bg-white rounded-lg shadow-md p-6 transition-shadow hover:shadow-lg ${className || ''}`}
      {...props}
    >
      {children}
    </div>
  )
);

Card.displayName = 'Card';
