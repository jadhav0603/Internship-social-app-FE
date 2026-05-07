import {StyleSheet} from 'react-native';
import {POST} from '../../global/constants';
import {Colors, spacing} from '../../theme';

export const editProfileScreenStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  absoluteFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: POST.cardMarginH,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
});
