import { useCallback, useEffect, useRef, useState } from "react";
import {
  Keyboard,
  Platform,
  findNodeHandle,
  UIManager,
  View,
  KeyboardEvent,
  LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type LayoutInfo = {
  pageY: number;
  height: number;
};

type Options = {
  minHeight?: number;
  topGap?: number;
};

export function useKeyboardSheetFix(options: Options = {}) {
  const { minHeight = 280, topGap = 12 } = options;

  const insets = useSafeAreaInsets();

  const rootRef = useRef<View | null>(null);

  const originalSheetHeightRef = useRef<number | null>(null);

  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [maxAvailableHeight, setMaxAvailableHeight] = useState<number | null>(
    null
  );

  const onSheetLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;

    if (!originalSheetHeightRef.current && height > 0) {
      originalSheetHeightRef.current = height;
    }
  }, []);

  const measureRoot = useCallback((): Promise<LayoutInfo | null> => {
    return new Promise((resolve) => {
      const node = findNodeHandle(rootRef.current);

      if (!node) {
        resolve(null);
        return;
      }

      UIManager.measureInWindow(node, (_x, y, _width, height) => {
        resolve({
          pageY: y,
          height,
        });
      });
    });
  }, []);

  const handleKeyboardShow = useCallback(
    async (event: KeyboardEvent) => {
      const root = await measureRoot();

      if (!root) return;

      const keyboardTopY = event.endCoordinates?.screenY;

      if (!keyboardTopY || keyboardTopY <= 0) return;

      const rootTopY = root.pageY;
      const rootBottomY = root.pageY + root.height;

      const overlap = Math.max(0, rootBottomY - keyboardTopY);

      const safeTopLimit = rootTopY + insets.top + topGap;

      const allowedHeightByKeyboard = Math.max(
        minHeight,
        keyboardTopY - safeTopLimit
      );

      const originalSheetHeight =
        originalSheetHeightRef.current ?? allowedHeightByKeyboard;

      /**
       * IMPORTANT:
       * Do not grow the sheet upward.
       * Keep original modal height.
       * Only shrink if keyboard leaves less space.
       */
      const finalHeight = Math.min(
        originalSheetHeight,
        allowedHeightByKeyboard
      );

      setKeyboardOffset(overlap);
      setMaxAvailableHeight(finalHeight);
    },
    [measureRoot, insets.top, minHeight, topGap]
  );

  const handleKeyboardHide = useCallback(() => {
    setKeyboardOffset(0);
    setMaxAvailableHeight(null);
  }, []);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      handleKeyboardShow
    );

    const hideSub = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      handleKeyboardHide
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [handleKeyboardShow, handleKeyboardHide]);

  return {
    rootRef,
    keyboardOffset,
    maxAvailableHeight,
    onSheetLayout,
  };
}
