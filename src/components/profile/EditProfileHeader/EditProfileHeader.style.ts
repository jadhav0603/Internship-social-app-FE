import {StyleSheet} from 'react-native';
import {Colors, Fonts} from '../../../theme';

export const editProfileHeaderStyles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    backgroundColor: 'transparent',
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.huge,
    fontWeight: Fonts.weight.bold,
    letterSpacing: -0.5,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 44,
    height: 44,
  },
});
