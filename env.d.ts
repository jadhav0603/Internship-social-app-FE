declare module '@env' {
  export const BACKEND_BASE_URL: string;
}

declare module 'react-native-vector-icons/MaterialCommunityIcons' {
  import {type ComponentType} from 'react';

  const MaterialCommunityIcons: ComponentType<{
    name: string;
    size?: number;
    color?: string;
  }>;

  export default MaterialCommunityIcons;
}
