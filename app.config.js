const { withAndroidManifest } = require("expo/config-plugins");
module.exports = ({ config }) => {
  const content =
    process.env.EXPO_PUBLIC_CONTENT_URL || "http://127.0.0.1:8765";
  if (
    process.env.EAS_BUILD_PROFILE === "production" &&
    !content.startsWith("https://")
  )
    throw new Error(
      "Production builds require EXPO_PUBLIC_CONTENT_URL pointing to your HTTPS content host.",
    );
  if (content.startsWith("http://")) {
    config.ios = {
      ...config.ios,
      infoPlist: {
        ...config.ios?.infoPlist,
        NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
        NSLocalNetworkUsageDescription:
          "Connect to your local Stoic development content server.",
      },
    };
    config = withAndroidManifest(config, (c) => {
      c.modResults.manifest.application[0].$["android:usesCleartextTraffic"] =
        "true";
      return c;
    });
  }
  return config;
};
