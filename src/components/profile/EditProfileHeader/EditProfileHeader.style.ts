import {StyleSheet} from 'react-native';
import {Colors, Fonts, Glass} from '../../../theme';

export const editProfileHeaderStyles = StyleSheet.create({
  absoluteFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.bold,
    letterSpacing: -0.5,
  },
  iconButton: {
    ...Glass.iconButton,
  },
  spacer: {
    width: 44,
    height: 44,
  },
});
