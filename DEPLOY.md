# Deploy DearMoon

The dist folder is the prepared static site. It includes the sample video and eight tracks. Upload its contents to a static HTTPS host. No server, database or runtime dependencies are required.

Generate share links from the public domain after publishing. Local preview links only work on this computer.

New links expire in the browser after 48 hours. This is not enforced deletion. The URL contains the frames and can be recovered. See EXPIRY.md for details.

Confirm permission to publicly distribute the music and sample video before publishing. The deployment bundle contains these files.

To rebuild the full bundle, run npm run build with the eight music filenames as arguments. A build without arguments includes no music.
