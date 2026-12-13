// Gate for the upload recovery heartbeat. R2Uploader can only be stalled while
// it holds a queued part that has stopped moving: bytes below PART_SIZE wait in
// its tail before anything is enqueued, and a paused uploader is meant to be
// idle. Neither "no part to send" case is a stall, and treating them as one is
// what raised the recovery dialog on short, static or paused takes.
//
// The clock is the uploader's own lastProgressAt (set when a part is queued and
// again on every completed part), so a slow-but-alive upload is not mistaken
// for a dead one.

// A part that has not moved for a full part timeout is dead: the uploader's own
// heartbeat aborts and retries a hung request well before this, so reaching it
// means the retry did not help and a recovery copy is worth saving.
export const UPLOAD_RECOVERY_MS = 120000;

// Longest idle time (ms) across the tracks that have work pending, or null when
// nothing is queued or every queue is paused.
export const uploadStallIdleMs = ({ screen, camera, now }) => {
  const pendingIdle = (uploader) => {
    if (!uploader || uploader.isPaused) return null;
    if (!(uploader.partQueue?.length > 0)) return null;
    return now - (Number(uploader.lastProgressAt) || now);
  };
  const idles = [pendingIdle(screen), pendingIdle(camera)].filter(
    (idle) => idle !== null
  );
  if (idles.length === 0) return null;
  return Math.max(...idles);
};
