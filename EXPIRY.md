# Link expiry

New links carry an expiry timestamp 24 hours (1 day) after generation. DearMoon checks it when opening a link, starting playback, and during playback. An expired link shows an expiry message.

Short links (`?s=...`) stored in Redis use a server-side 24-hour TTL (`EX 86400`), so Redis automatically deletes expired entries from the database after 1 day. Fallback `#v4.` URLs contain embedded frames with browser-enforced expiry.

Existing links created before expiry changes retain the expiry timestamp stored when they were generated.

The sample in assets/sample.mp4 is the user's supplied clip converted to H.264. It is intentionally included as a demo asset. Other uploads stay on the creator's device.
