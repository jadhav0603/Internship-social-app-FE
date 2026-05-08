import React from 'react';
import Svg, {Path, Line} from 'react-native-svg';

type PasswordVisibilityIconProps = {
  color?: string;
  size?: number;
  visible: boolean;
};

const PasswordVisibilityIcon = ({
  color = '#fff7ff',
  size = 18,
  visible,
}: PasswordVisibilityIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2 12C3.9 8.7 7.4 6.5 12 6.5C16.6 6.5 20.1 8.7 22 12C20.1 15.3 16.6 17.5 12 17.5C7.4 17.5 3.9 15.3 2 12Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M12 14.8C13.5464 14.8 14.8 13.5464 14.8 12C14.8 10.4536 13.5464 9.2 12 9.2C10.4536 9.2 9.2 10.4536 9.2 12C9.2 13.5464 10.4536 14.8 12 14.8Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {!visible ? (
      <Line
        x1="4"
        y1="20"
        x2="20"
        y2="4"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    ) : null}
  </Svg>
);

export default PasswordVisibilityIcon;
