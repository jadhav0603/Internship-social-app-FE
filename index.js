import 'react-native-gesture-handler';
import { enableScreens, enableFreeze } from 'react-native-screens';
import {installThemeColorPreprocessors} from './src/theme/themeRuntime';
enableScreens(true);
enableFreeze(true);
installThemeColorPreprocessors();
import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => App);
