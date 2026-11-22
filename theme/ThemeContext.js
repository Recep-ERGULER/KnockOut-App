// theme/ThemeContext.js
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkColors, lightColors } from './theme';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setDark] = useState(true);
  const hasSelectedTheme = useRef(false);
  const pendingSave = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('@theme').then(value => {
      if (active && !hasSelectedTheme.current && value) setDark(value === 'dark');
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const setIsDarkMode = useCallback(value => {
    hasSelectedTheme.current = true;
    setDark(value);
    // Apply immediately; serialize writes so rapid toggles preserve the last choice.
    const save = pendingSave.current.then(() => AsyncStorage.setItem('@theme', value ? 'dark' : 'light'));
    pendingSave.current = save.catch(() => {});
    return save;
  }, []);
  const colors = isDarkMode ? darkColors : lightColors;
  const value = useMemo(() => ({ isDarkMode, setIsDarkMode, colors }), [isDarkMode, setIsDarkMode, colors]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
