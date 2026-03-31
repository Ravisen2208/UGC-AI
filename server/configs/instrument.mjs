import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: "https://3ecd17aa8fab60fad133d404fc1db6eb@o4511115473256448.ingest.us.sentry.io/4511115476205568",
  // Setting this option to true will send default PII data to Sentry.
  // For example, automatic IP address collection on events
  sendDefaultPii: true,
});