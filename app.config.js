// app.config.js (Created in the ROOT directory)

export default {
  expo: {
    "name": "Hang Time Timer",
    "slug": "hang-time-timer",
    "version": "1.0.0",
    "orientation": "portrait",
    
    // Fixes the deep linking/scheme warning
    "scheme": "hangtimer", 
    
    "userInterfaceStyle": "automatic",
    "assetBundlePatterns": ["**/*"],
    "ios": { "supportsTablet": true },
    "android": { "adaptiveIcon": { "backgroundColor": "#222222" } },
    "web": { "favicon": "./assets/favicon.png" }
  }
};