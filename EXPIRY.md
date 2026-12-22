# Link expiry

New links carry an expiry timestamp 48 hours after generation. DearMoon checks it when opening a link, starting playback, and during playback. An expired link shows an expiry message.

This is browser-enforced expiry. The current site has no stored uploads or database, so there is no server object to delete. The embedded frames can still be extracted from a copied URL. A modified client or clock can bypass the expiry.

Enforceable deletion and short links require server storage with a 48-hour retention policy. Existing links created before expiry was added have no expiry timestamp.

The sample in assets/sample.mp4 is the user's supplied clip converted to H.264. It is intentionally included as a demo asset. Other uploads stay on the creator's device.
