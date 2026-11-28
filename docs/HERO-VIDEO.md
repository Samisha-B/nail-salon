# Selected Work video (scroll scrubbing)

The Selected Work section on the homepage scrubs a video with the scroll position. Put these two files in `public/videos/`:

- `selected-work.mp4` the background video, about 10 seconds
- `selected-work-poster.jpg` the first frame, shown while the video loads, on reduced-motion devices, and if the video is missing

If the files are missing the section still works: it shows the plum gradient and the floating photos.

## Making a video that scrubs smoothly

Scrubbing seeks to arbitrary frames, so the video needs a keyframe on every frame (all-intra). Keep it about 10 seconds, muted, and around 1280 px wide. Run:

```bash
ffmpeg -i input.mp4 -an -vf "scale=1280:-2,fps=24" -c:v libx264 -g 1 -crf 26 -pix_fmt yuv420p -movflags +faststart public/videos/selected-work.mp4
ffmpeg -i input.mp4 -frames:v 1 -q:v 3 public/videos/selected-work-poster.jpg
```

If the file is bigger than about 12 MB, raise `-crf` (28 or 30) or shorten the clip.

## Behaviour

- Start of the section shows the first frame, the middle shows the middle, the end shows the last frame.
- Scrolling up rewinds. When scrolling stops the video holds its frame.
- The section is pinned while it plays and releases when it finishes.
- Mobile: fewer photos, no blur, shorter scroll distance.
- Reduced motion: no pinning and no scrubbing, just the poster and headline.
