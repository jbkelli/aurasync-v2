module.exports = {
  expo: require('./app.json').expo,
  plugins: [
    './app.plugin.js',
    [
      'expo-build-properties',
      {
        android: {
          kotlinVersion: '1.9.24',
          enableProguardInReleaseBuilds: false,
          enableShrinkResourcesInReleaseBuilds: false,
        },
        ios: {},
      },
    ],
  ],
};
