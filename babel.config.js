// Babel config for Expo SDK 58.
//
// `babel-preset-expo` automatically adds the `react-native-worklets/plugin`
// (which `react-native-reanimated/plugin` re-exports) when Reanimated 4 is
// installed. Adding it again here would run the plugin twice, so we keep the
// preset-only config recommended for Expo projects.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
