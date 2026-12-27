# Pick 6 Pack
Use Node 24 and npm ci. Run npm run dev to edit src/pages/index.astro and npm run build to generate dist. Netlify builds the main branch and publishes dist only. Root HTML and legacy photos are retained for historical reference and excluded from the release.

The Houston Texans photograph is from https://www.pexels.com/photo/man-in-white-80-jersey-shirt-playing-football-209984/ . The Anton typeface is distributed under the SIL Open Font License included in public.

## Writing and publishing

Open **Open Blog Editor.cmd** on Windows. On this computer Node and Git are already set up. Keep the editor window open while writing. If your browser does not open, use http://127.0.0.1:46167/ on the same computer.

- Start a post or select a published article to edit. Title, byline, date, topic, description and story are required for publication. Change the default Pick 6 Pack byline as needed.
- Select a built-in cover or upload a photo. Leave blank lines between paragraphs. Select text and use the formatting toolbar for Markdown.
- Drafts autosave in the current Windows profile under %LOCALAPPDATA%\Pick6Pack\Drafts. Unsaved drafts are never included in the website build. Preview before publishing.
- Publish sends a public commit to the connected GitHub repository. The date is displayed on the post and controls sorting. It does not schedule publication. Netlify builds automatically after a push. Editing a published headline keeps its URL.
- The local editor is not deployed. On another PC use a fresh clone with Node 24, npm ci and authorized Git push access. Drafts remain on the original PC.

Archive source: March and August 2025 and January 2025 Wayback snapshots of picksixpack.com. Historical posts retain original datelines and bylines. Embedded social posts link to their original sources.

Blog image credits on Pexels: https://www.pexels.com/photo/7154760/ , https://www.pexels.com/photo/128457/ , https://www.pexels.com/photo/38184658/ and https://www.pexels.com/photo/29401905/ .
