# Frigga Cloud submission checklist

1. Extract the project and open the AssetOps folder in VS Code.
2. Install Node.js 24 LTS and MongoDB Community Server (or configure Atlas).
3. Use README setup steps, generate a unique JWT secret, choose seed password, run `npm run seed` and `npm run dev`.
4. Review and understand the source. Run `npm test`, `npm run test:integration`, `npm run lint`, and `npm run build` locally.
5. Install the mandatory Code0 extension. Perform 3–5 activities from CODE0_USAGE.md and record the actual prompts, suggestions, accepted/rejected changes, independent checks and outcomes.
6. Review the automated test and browser results in TESTING.md. Add your own findings and screenshots if you make changes.
7. Record a 3–5 minute demo if desired. Show the administrator dashboard, asset creation/assignment, employee reporting, technician resolution, maintenance and a terminal test run. Do not reveal passwords, tokens or MongoDB credentials.
8. Create an empty **public** GitHub repository named AssetOps-MERN. If updating your existing repository, copy the new source into it (keep its .git folder and private .env files).
9. For a fresh repository run:
   ```powershell
   git init
   git add .
   git status
   git commit -m "Build and verify AssetOps MERN application"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/AssetOps-MERN.git
   git push -u origin main
   ```
   Review the staged files before committing. .env, node_modules, dist and test databases should not appear. If using an existing repository, keep its original remote and commit history.
10. Confirm GitHub Actions results and README links; submit your public repository link and, if recorded, your demo video link.

