import { createContext, useContext } from 'react';

export type Theme = 'dark' | 'light';

interface ThemeValue {
  theme: Theme;
  toggle: () => void;
}

export const ThemeContext = createContext<ThemeValue>({ theme: 'dark', toggle: () => {} });

export const useTheme = () => useContext(ThemeContext);
