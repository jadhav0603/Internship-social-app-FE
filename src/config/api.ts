// @ts-ignore react-native-dotenv is resolved at build time.
import {BACKEND_BASE_URL} from '@env';

export const SERVER_BASE_URL = BACKEND_BASE_URL;
export const API_BASE_URL = `${SERVER_BASE_URL}/api`;
export const SOCKET_BASE_URL = SERVER_BASE_URL;
