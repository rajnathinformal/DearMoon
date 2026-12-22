# DearMoon

Run `npm start` with Node 20 or newer, then open [DearMoon](http://127.0.0.1:4186/). No package installation is needed. Use the server because the site uses browser modules.

## Music

Drop MP3, M4A, AAC, WAV or OGG clips into `music/` and refresh. MP3 is a good default for playback across devices. Songs play for up to 30 seconds. Playback fits the complete frame to the display. The note appears during the last five seconds. A tap starts playback. The included Moonrise instrumental is available without any extra files.

The local catalog uses filenames to identify songs. Renaming or removing a track breaks its music in earlier links. Tracks in the local music folder are ignored by Git.

## Publishing

Run `npm run build` to prepare a static site in `dist/` with Moonrise and silent playback. To include other tracks you have permission to distribute, pass their exact filenames, for example `npm run build -- "My Song.mp3"`. Deploy only the contents of dist to an HTTPS static host. Regenerate links on that host before sending them. Localhost links work only on the computer running the server.

## Privacy

The editor reads the full image at its original aspect ratio. Use Rotate for sideways clips. ASCII portrait samples the full frame at 10 fps with up to 192 characters on the long edge. Starlight uses 8 fps with up to 144 points on the long edge. These are stylized animations. The original full-resolution video is never embedded. DearMoon packs those lights, the names, the message and a song identifier into a compressed URL fragment. No upload endpoint, database, tracking script or third-party fonts are used. Anyone with the complete URL can recover the pattern and text. It may be saved in browser history or forwarded. Share privately and use photos with permission.

The shown image is a stylized reconstruction. Only choose footage you are comfortable sharing in full. Old links cannot recover previously cropped areas. Videos can produce links thousands of characters long. Short, steady clips give smaller links. Some chat apps may truncate them. The recipient needs a modern browser with DecompressionStream support.



