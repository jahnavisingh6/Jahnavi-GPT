import fs from "node:fs";
import path from "node:path";

const envPath = path.join(process.cwd(), ".env.local");

const requiredVars = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NVIDIA_API_KEY",
  "ADMIN_SECRET",
];

function parseEnvFile(content) {
  const values = new Map();

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    values.set(key, value);
  }

  return values;
}

function isPlaceholder(value) {
  return (
    !value ||
    value === "change-this-secret" ||
    value.startsWith("your-")
  );
}

if (!fs.existsSync(envPath)) {
  console.error("Missing .env.local");
  console.error("Copy .env.example to .env.local and fill your secrets first.");
  process.exit(1);
}

const envValues = parseEnvFile(fs.readFileSync(envPath, "utf8"));
const missing = requiredVars.filter((key) => isPlaceholder(envValues.get(key)));

if (missing.length) {
  console.error("Setup is incomplete. Fill these values in .env.local:");
  for (const key of missing) {
    console.error(`- ${key}`);
  }
  console.error("");
  console.error("After that:");
  console.error("- Run supabase/schema.sql in the Supabase SQL editor");
  console.error("- Restart npm run dev");
  process.exit(1);
}

console.log("Environment variables look ready.");
console.log("Next steps:");
console.log("- Run supabase/schema.sql in the Supabase SQL editor");
console.log("- Start the app with npm run dev");
console.log("- Log in at /admin with ADMIN_SECRET");
console.log("- Add several small public entries");
