import clsx from 'clsx';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  as: Tag = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-display font-bold rounded-full text-center leading-tight transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-moss text-paper hover:bg-fern',
    dark: 'bg-moss text-paper hover:bg-fern',
    secondary: 'bg-transparent text-ink border-2 border-ink/60 hover:bg-ink hover:text-paper',
    ghost: 'bg-transparent text-ink/75 hover:text-ink underline underline-offset-4 decoration-2 decoration-line hover:decoration-ink',
  };
  const sizes = {
    sm: 'text-sm px-3.5 py-2',
    md: 'text-[15px] px-5 py-3',
    lg: 'text-base px-6 py-3.5',
  };
  return (
    <Tag className={clsx(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </Tag>
  );
}
