// ── Frame-accurate, real-time-free video exporter ───────────────────────────
// MediaRecorder records a *screen capture*: frame count depends on how fast the
// GPU happens to be, so fast cutting sections stutter and the duration drifts.
// This exporter instead renders each frame explicitly at exactly 1/FPS, encodes
// it with WebCodecs (VideoEncoder) and muxes a proper MP4 with an exact
// timestamped AAC audio track. Output is CFR (constant frame rate) → no stutter,
// no dropped frames, and the audio/video stay in perfect sync.
// If WebCodecs is unavailable, callers fall back to the MediaRecorder path.

import { Muxer, ArrayBufferTarget, FileSystemWritableFileStreamTarget } from "mp4-muxer";

export type MuxerLike = {
  addVideoChunk: (chunk: EncodedVideoChunk, meta?: EncodedVideoChunkMetadata) => void;
  addAudioChunk: (chunk: EncodedAudioChunk, meta?: EncodedAudioChunkMetadata) => void;
  finalize: () => void;
};

export function isFrameAccurateExportSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.VideoEncoder === "function" &&
    typeof window.AudioEncoder === "function" &&
    typeof window.VideoFrame === "function"
  );
}

// Both tracks are generated from the same clock, so ONE shared offset keeps them locked
// together. (Per-track "offset" was the cause of drifting/garbled audio/video sync.)
const mp4Partial = {
  firstTimestampBehavior: "cross-track-offset" as const,
};

export function createMp4Muxer(opts: {
  width: number;
  height: number;
  fps: number;
  sampleRate: number;
  channels?: number;
  fileStream?: unknown;
}): { muxer: Muxer<ArrayBufferTarget> | Muxer<FileSystemWritableFileStreamTarget>; finish: () => Blob | null } {
  const video = { codec: "avc" as const, width: opts.width, height: opts.height, frameRate: opts.fps };
  const audio = { codec: "aac" as const, numberOfChannels: opts.channels ?? 2, sampleRate: opts.sampleRate };

  if (opts.fileStream) {
    const muxer = new Muxer({
      target: new FileSystemWritableFileStreamTarget(
        opts.fileStream as FileSystemWritableFileStream,
        { chunkSize: 4 * 1024 * 1024 },
      ),
      video,
      audio,
      // metadata at the end → truly zero-RAM streaming straight to disk
      fastStart: false,
      ...mp4Partial,
    });
    return { muxer, finish: () => null };
  }

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video,
    audio,
    fastStart: "in-memory", // plays instantly (moov up front) when we hand over a Blob
    ...mp4Partial,
  });
  return {
    muxer,
    finish: () => {
      muxer.finalize();
      const buffer = (muxer.target as ArrayBufferTarget).buffer;
      return new Blob([buffer], { type: "video/mp4" });
    },
  };
}

/** Hardware-friendly AVC config (High profile, level 4.2 handles 1080×1920@30). */
export async function pickVideoEncoderConfig(width: number, height: number, fps: number, bitrate: number) {
  const candidates: VideoEncoderConfig[] = [
    { codec: "avc1.64002a", width, height, bitrate, framerate: fps, avc: { format: "avc" } },
    { codec: "avc1.4d0028", width, height, bitrate, framerate: fps, avc: { format: "avc" } },
    { codec: "avc1.42e01e", width, height, bitrate, framerate: fps, avc: { format: "avc" } },
  ];
  for (const cfg of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported(cfg);
      if (support.supported) return cfg;
    } catch {
      /* try next */
    }
  }
  return candidates[candidates.length - 1];
}

export async function pickAudioEncoderConfig(sampleRate: number, channels: number, bitrate = 192_000) {
  const candidates: AudioEncoderConfig[] = [
    { codec: "mp4a.40.2", sampleRate, numberOfChannels: channels, bitrate },
    { codec: "opus", sampleRate, numberOfChannels: channels, bitrate: 128_000 },
  ];
  for (const cfg of candidates) {
    try {
      const support = await AudioEncoder.isConfigSupported(cfg);
      if (support.supported) return cfg;
    } catch {
      /* try next */
    }
  }
  return candidates[0];
}

/**
 * Encode interleaved stereo Float32 into AAC chunks.
 * `exactSeconds` forces the number of encoded samples to match the video length exactly
 * (AAC works in 1024-sample blocks; without this the audio track ends up a few ms longer
 * than the picture and the drift is audible on longer videos).
 */
export function encodeAudioInto(
  muxer: MuxerLike,
  cfg: AudioEncoderConfig,
  L: Float32Array,
  R: Float32Array,
  totalSamples: number,
  sampleRate: number,
  exactSeconds?: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const encoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (e) => reject(e),
    });
    encoder.configure(cfg);

    const CHUNK = 1024; // frames per AudioData block
    const CH = 2;
    const target = exactSeconds
      ? Math.round(exactSeconds * sampleRate)
      : totalSamples;
    const usable = Math.min(totalSamples, target);
    const interleaved = new Float32Array(new ArrayBuffer(CHUNK * CH * 4));
    for (let off = 0; off < usable; off += CHUNK) {
      const n = Math.min(CHUNK, usable - off);
      for (let i = 0; i < n; i++) {
        interleaved[i * 2] = L[off + i];
        interleaved[i * 2 + 1] = R[off + i];
      }
      const data = n === CHUNK ? interleaved : interleaved.slice(0, n * CH);
      const audioData = new AudioData({
        format: "f32",
        sampleRate,
        numberOfFrames: n,
        numberOfChannels: CH,
        timestamp: Math.round((off / sampleRate) * 1_000_000),
        data: data as Float32Array<ArrayBuffer>,
      });
      encoder.encode(audioData);
      audioData.close();
    }

    encoder
      .flush()
      .then(() => {
        encoder.close();
        resolve();
      })
      .catch(reject);
  });
}
