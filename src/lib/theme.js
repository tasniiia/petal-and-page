import { useCallback, useEffect, useState } from 'react';

// Light or dark. With no saved choice the page follows the device; tapping the toggle saves a choice.
const KEY = 'petalpage.theme';
const META = { light: '#FBF8EC', dark: '#0F1A14' };

function stored() {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

function systemTheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme]);
}

export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || stored() || systemTheme());

  // Follow the device while the person hasn't chosen.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = () => {
      if (stored()) return;
      const next = mq.matches ? 'dark' : 'light';
      apply(next);
      setTheme(next);
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the choice lasts for this visit */
    }
    apply(next);
    setTheme(next);
  }, [theme]);

  return { theme, toggle };
}
