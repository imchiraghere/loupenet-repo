import { execSync } from "child_process";
import readline from "readline";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question("Enter commit message: ", (message) => {
  rl.close();

  if (!message.trim()) {
    console.error("❌ Commit message cannot be empty.");
    process.exit(1);
  }

  try {
    console.log("📦 Adding files...");
    execSync("git add .", { stdio: "inherit" });

    console.log("📝 Committing...");
    execSync(`git commit -m "${message}"`, { stdio: "inherit" });

    console.log("🚀 Pushing to GitHub...");
    execSync("git push", { stdio: "inherit" });

    console.log("✅ Sync complete!");
  } catch (err) {
    console.error("❌ Sync failed:", err.message);
    process.exit(1);
  }
});
