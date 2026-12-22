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
    'inline-flex items-center justify-center gap-2 font-display font-extrabold rounded-2xl text-center leading-tight transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-petal text-white shadow-[0_3px_0_rgb(214_71_122)] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_1px_0_rgb(214_71_122)]',
    dark: 'bg-petal text-white shadow-[0_3px_0_rgb(214_71_122)] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_1px_0_rgb(214_71_122)]',
    secondary: 'bg-card text-ink shadow-[0_0_0_1.5px_rgb(var(--c-line)),0_3px_0_rgb(var(--c-line))] hover:bg-tint active:translate-y-0.5',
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
