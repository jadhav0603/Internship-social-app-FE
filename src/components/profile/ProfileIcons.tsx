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

export const EditPencilIcon = ({
  color = Colors.text.primary,
  size = 16,
}: {
  color?: string;
  size?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 20H8L18.5 9.5C19.33 8.67 19.33 7.33 18.5 6.5C17.67 5.67 16.33 5.67 15.5 6.5L5 17V20Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M13.5 8.5L16.5 11.5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const BookmarkOutlineIcon = ({
  color = Colors.text.primary,
  size = 12,
}: {
  color?: string;
  size?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 4.5H17C17.55 4.5 18 4.95 18 5.5V19.5L12 15.5L6 19.5V5.5C6 4.95 6.45 4.5 7 4.5Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const FriendsGroupIcon = ({
  color = Colors.text.primary,
  size = 12,
}: {
  color?: string;
  size?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="9" cy="9" r="2.75" stroke={color} strokeWidth={1.7} />
    <Circle cx="16.5" cy="8.25" r="2.25" stroke={color} strokeWidth={1.5} />
    <Path
      d="M4.75 18.25C4.75 15.76 6.77 13.75 9.25 13.75H10.75C13.23 13.75 15.25 15.76 15.25 18.25"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M14.25 14.75C15.11 14.24 16.09 14 17.25 14C19.05 14 20.5 15.32 20.5 17.13"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ImageOutlineIcon = ({
  color = Colors.text.primary,
  size = 22,
}: {
  color?: string;
  size?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="4.5"
      y="5.5"
      width="15"
      height="13"
      rx="2.5"
      stroke={color}
      strokeWidth="1.8"
      fill="none"
    />
    <Path
      d="M7.5 15L10.2 12.3C10.6 11.9 11.2 11.9 11.6 12.3L13.5 14.2C13.9 14.6 14.5 14.6 14.9 14.2L16.7 12.4C17.1 12 17.7 12 18.1 12.4L19.5 13.8"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
    <Path
      d="M9 9.25H9.01"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </Svg>
);

export const PaletteSwatchIcon = ({
  color = Colors.text.primary,
  size = 22,
}: {
  color?: string;
  size?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 4.5C7.58 4.5 4 7.86 4 12C4 15.31 6.62 18 9.86 18H11.15C11.8 18 12.33 18.52 12.33 19.17C12.33 19.63 12.7 20 13.17 20H13.6C17.69 20 20.5 17.08 20.5 13.4C20.5 8.5 16.7 4.5 12 4.5Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="8.2" cy="11.1" r="1" fill={color} />
    <Circle cx="10.8" cy="8.4" r="1" fill={color} />
    <Circle cx="14.1" cy="8.7" r="1" fill={color} />
    <Circle cx="16" cy="11.6" r="1" fill={color} />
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
