import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { plainStorage } from '@/lib/storage';
import { fontScales, TEXT_SIZES, type FontScale, type TextSizeId } from './tokens';

/*
 * Native port of the web app's src/utils/textSize.js. The reader's text
 * size is kept on this device only; every screen reads font sizes from
 * useFonts(), the way the web scales its --font-size-* tokens.
 */
const KEY = 'bs_text_size';

type TextSizeContextValue = {
  size: TextSizeId;
  fonts: FontScale;
  setSize: (size: TextSizeId) => void;
};

const TextSizeContext = createContext<TextSizeContextValue>({
  size: 'standard',
  fonts: fontScales.standard,
  setSize: () => {},
});

const isTextSize = (value: unknown): value is TextSizeId => TEXT_SIZES.some((s) => s.id === value);

export function TextSizeProvider({ children }: { children: ReactNode }) {
  const [size, setSizeState] = useState<TextSizeId>('standard');

  useEffect(() => {
    plainStorage.get(KEY).then((value) => {
      if (isTextSize(value)) setSizeState(value);
    });
  }, []);

  const setSize = useCallback((next: TextSizeId) => {
    setSizeState(next);
    void plainStorage.set(KEY, next);
  }, []);

  const value = useMemo(() => ({ size, fonts: fontScales[size], setSize }), [size, setSize]);

  return <TextSizeContext.Provider value={value}>{children}</TextSizeContext.Provider>;
}

export const useTextSize = () => useContext(TextSizeContext);
export const useFonts = () => useContext(TextSizeContext).fonts;
