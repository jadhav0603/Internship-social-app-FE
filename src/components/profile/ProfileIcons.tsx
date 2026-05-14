import React from 'react';
import Svg, {Circle, Path, Rect} from 'react-native-svg';
import {Colors} from '../../theme';

export const SignOutIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M16 17l5-5-5-5"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M21 12H9"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const BackIcon = ({color = Colors.text.primary}: {color?: string}) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ShareIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const SettingsIcon = ({color = Colors.text.primary}: {color?: string}) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 8.8A3.2 3.2 0 1 0 12 15.2A3.2 3.2 0 1 0 12 8.8z"
      stroke={color}
      strokeWidth={1.7}
    />
    <Path
      d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a1.9 1.9 0 0 1-2.7 2.7l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a1.9 1.9 0 1 1-3.8 0v-.2a1 1 0 0 0-.7-.9 1 1 0 0 0-1.1.2l-.1.1a1.9 1.9 0 1 1-2.7-2.7l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a1.9 1.9 0 1 1 0-3.8h.2a1 1 0 0 0 .9-.7 1 1 0 0 0-.2-1.1l-.1-.1a1.9 1.9 0 0 1 2.7-2.7l.1.1a1 1 0 0 0 1.1.2h.1a1 1 0 0 0 .6-.9V4a1.9 1.9 0 1 1 3.8 0v.2a1 1 0 0 0 .6.9h.1a1 1 0 0 0 1.1-.2l.1-.1a1.9 1.9 0 0 1 2.7 2.7l-.1.1a1 1 0 0 0-.2 1.1v.1a1 1 0 0 0 .9.6H20a1.9 1.9 0 1 1 0 3.8h-.2a1 1 0 0 0-.9.6Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const AddFriendIcon = () => (
  <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="9" cy="7" r="4" stroke={Colors.text.primary} strokeWidth={1.7} />
    <Path
      d="M19 8v6M16 11h6"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const GridTabIcon = ({active}: {active: boolean}) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    {[3, 13].map(x =>
      [3, 13].map(y => (
        <Rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="8"
          height="8"
          rx="2"
          stroke={active ? Colors.text.primary : Colors.text.tertiary}
          strokeWidth={1.7}
        />
      )),
    )}
  </Svg>
);

export const ImageTabIcon = ({active}: {active: boolean}) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Rect
      x="3"
      y="5"
      width="18"
      height="14"
      rx="3"
      stroke={active ? Colors.text.primary : Colors.text.tertiary}
      strokeWidth={1.7}
    />
    <Path
      d="M8 14l2.6-2.6a1.2 1.2 0 0 1 1.7 0L15 14l1.4-1.4a1.2 1.2 0 0 1 1.7 0L20 14.5"
      stroke={active ? Colors.text.primary : Colors.text.tertiary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="9"
      cy="9"
      r="1.4"
      fill={active ? Colors.text.primary : Colors.text.tertiary}
    />
  </Svg>
);

export const VideoTabIcon = ({active}: {active: boolean}) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Rect
      x="3"
      y="4"
      width="18"
      height="16"
      rx="4"
      stroke={active ? Colors.text.primary : Colors.text.tertiary}
      strokeWidth={1.7}
    />
    <Path
      d="M10 9.5l5 2.5-5 2.5v-5z"
      fill={active ? Colors.text.primary : Colors.text.tertiary}
    />
  </Svg>
);

export const TaggedTabIcon = ({active}: {active: boolean}) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20.59 13.41L11 3H4v7l9.59 10.59a2 2 0 0 0 2.82 0l4.18-4.18a2 2 0 0 0 0-2.82z"
      stroke={active ? Colors.text.primary : Colors.text.tertiary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="7.5"
      cy="7.5"
      r="1.5"
      fill={active ? Colors.text.primary : Colors.text.tertiary}
    />
  </Svg>
);
