// Railway hosting setup. Preview with `railway config plan`, then `railway config apply`.
// package.json lives in this folder, not the repo root, so Railway keeps
// detecting the app itself as Python.
import { defineRailway, github, preserve, project, service, volume } from "railway/iac";

export default defineRailway(() => {
  // Product photos. Without this, every deploy would delete them.
  // 500 MB is the most the free/trial plan allows; raise sizeMB after upgrading.
  const uploads = volume("uploads", { region: "ams", sizeMB: 500 });

  const web = service("web", {
    source: github("ABDULAFEEZ12/moromokeh", { branch: "main" }),
    // Gunicorn binds to 0.0.0.0:$PORT by itself when PORT is set.
    start: "gunicorn run:app --workers 3 --threads 2 --timeout 30",
    // moromokeh.com itself forwards here from Namecheap.
    domains: ["www.moromokeh.com"],
    healthcheck: "/healthz",
    healthcheckTimeout: 120,
    // One instance only: Railway volumes can't be shared between replicas.
    // Amsterdam ("ams") is close to the MongoDB Atlas cluster (Paris).
    replicas: { ams: 1 },
    volumeMounts: { "/app/static/uploads": uploads },
    env: {
      FLASK_ENV: "production",
      MONGO_DB_NAME: "moromokeh",
      // preserve() = the value is set in Railway, never in this file.
      SECRET_KEY: preserve(),
      MONGO_URI: preserve(),
      SITE_URL: preserve(),
      SQUADCO_SECRET_KEY: preserve(),
      SQUADCO_ENV: preserve(),
      ORDER_NOTIFY_EMAIL: preserve(),
      MAIL_SERVER: preserve(),
      MAIL_PORT: preserve(),
      MAIL_USERNAME: preserve(),
      MAIL_PASSWORD: preserve(),
    },
  });

  return project("moromokeh", { resources: [web, uploads] });
});
