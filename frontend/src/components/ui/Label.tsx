import React from 'react';

interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  children: React.ReactNode;
}

export const Label: React.FC<LabelProps> = ({ className = '', children, ...props }) => {
  const classes = `text-sm font-medium text-gray-700 ${className}`;
  
  return (
    <label className={classes} {...props}>
      {children}
    </label>
  );
};