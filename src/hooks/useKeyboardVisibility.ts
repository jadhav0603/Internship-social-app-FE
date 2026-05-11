import {useEffect, useState} from 'react';
import {Keyboard, Platform} from 'react-native';

const KEYBOARD_SHOW_EVENT =
  Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';

const KEYBOARD_HIDE_EVENT =
  Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

export const useKeyboardVisibility = () => {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(
    Keyboard.isVisible?.() ?? false,
  );

  useEffect(() => {
    const showSubscription = Keyboard.addListener(KEYBOARD_SHOW_EVENT, () => {
      setIsKeyboardVisible(true);
    });

    const hideSubscription = Keyboard.addListener(KEYBOARD_HIDE_EVENT, () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return isKeyboardVisible;
};
