/**
 * API Base URL Configuration
 *
 * FOR PHYSICAL DEVICE (WiFi):
 *   Use your PC's local IP on port 5000
 *   Find it by running: ipconfig  →  look for "IPv4 Address"
 *   Current machine IP: 192.168.0.210
 *
 * FOR USB DEBUGGING (adb reverse):
 *   Run: adb reverse tcp:5000 tcp:5000
 *   Then change URL to: 'http://localhost:5000/api'
 *
 * FOR ANDROID EMULATOR:
 *   Use: 'http://10.0.2.2:5000/api'
 */

// ✅ Change this IP if your machine IP changes (run `ipconfig` to check)
export const API_BASE_URL = 'http://localhost:5000/api';
