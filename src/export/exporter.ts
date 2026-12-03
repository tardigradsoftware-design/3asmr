import { W } from '../core/types';
import type { Settings } from '../core/types';
import { Sim } from '../core/sim';
import { Renderer } from '../render/renderer';
import { renderSoundtrack } from '../audio/synth';
import { scheduleEvent } from '../audio/synth';

export class ExportCancelled extends Error {
  constructor() { super('cancelled'); this.name = 'ExportCancelled'; }
}

export interface ExportResult { blob: Blob; ext: string; mime: string; }
export type ProgressFn = (p: { progress: number; label: string }) => void;

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

function dims(res: number): { w: number; h: number } {
  return { w: res, h: Math.round((res * 16) / 9) };
}

/**
 * Export a vertical video. Primary path: deterministic frame-by-frame WebCodecs
 * (silky smooth even on slow phones). Fallback: real-time MediaRecorder.
 */
export async function exportVideo(
  settings: Settings,
  onProgress: ProgressFn,
  isCancelled: () => boolean,
): Promise<ExportResult> {
  const { w, h } = dims(settings.resolution);
  const webCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
  if (webCodecs) {
    try {
      return await exportWebCodecs(settings, w, h, onProgress, isCancelled);
    } catch (e) {
      if (e instanceof ExportCancelled) throw e;
      console.warn('WebCodecs export failed, falling back to MediaRecorder:', e);
    }
  }
  return exportMediaRecorder(settings, w, h, onProgress, isCancelled);
}

async function exportWebCodecs(
  settings: Settings, w: number, h: number,
  onProgress: ProgressFn, isCancelled: () => boolean,
): Promise<ExportResult> {
  const mb = await import('mediabunny');
  let codec: 'avc' | 'vp9' | null = null;
  let mp4 = false;
  if (await mb.canEncodeVideo('avc', { width: w, height: h })) { codec = 'avc'; mp4 = true; }
  else if (await mb.canEncodeVideo('vp9', { width: w, height: h })) { codec = 'vp9'; mp4 = false; }
  if (!codec) throw new Error('no-video-encoder');

  const wantAudio = settings.soundMode !== 'off';
  let audioCodec: 'aac' | 'opus' | null = null;
  if (wantAudio) {
    if (mp4 && await mb.canEncodeAudio('aac')) audioCodec = 'aac';
    else if (!mp4 && await mb.canEncodeAudio('opus')) audioCodec = 'opus';
    else if (await mb.canEncodeAudio('opus')) { audioCodec = 'opus'; }
  }

  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const renderer = new Renderer();
  renderer.sprites.loadPhoto(settings.photo);
  if (settings.photo) await new Promise((r) => setTimeout(r, 120)); // let photo decode

  const sim = new Sim(settings, { collectEvents: true });
  const target = new mb.BufferTarget();
  const output = new mb.Output({
    format: mp4 ? new mb.Mp4OutputFormat() : new mb.WebMOutputFormat(),
    target,
  });
  const video = new mb.CanvasSource(canvas, { codec, bitrate: mb.QUALITY_HIGH, keyFrameInterval: 2 });
  output.addVideoTrack(video);
  let audio: InstanceType<typeof mb.AudioBufferSource> | null = null;
  if (audioCodec) {
    audio = new mb.AudioBufferSource({ codec: audioCodec, bitrate: 128_000 });
    output.addAudioTrack(audio);
  }
  await output.start();

  const fps = settings.fps;
  // Generous cap: slow-motion modes (glass) advance sim-time slower than frames.
  const maxFrames = Math.ceil((settings.duration + 8) * fps);
  let frame = 0;
  try {
    while (!sim.finished && frame < maxFrames) {
      if (isCancelled()) throw new ExportCancelled();
      sim.step(1 / fps);
      renderer.render(ctx, sim, w);
      await video.add(frame / fps, 1 / fps);
      frame++;
      if (frame % 4 === 0) {
        onProgress({ progress: Math.min(0.9, frame / maxFrames), label: `Kare ${frame}` });
        await tick();
      }
    }
    if (isCancelled()) throw new ExportCancelled();
    if (audio) {
      onProgress({ progress: 0.93, label: 'Ses işleniyor…' });
      const buffer = await renderSoundtrack(sim.events, sim.t, settings);
      await audio.add(buffer);
    }
    onProgress({ progress: 0.97, label: 'Dosya yazılıyor…' });
    await output.finalize();
    const buffer = target.buffer;
    if (!buffer) throw new Error('empty-output');
    const mime = mp4 ? 'video/mp4' : 'video/webm';
    return { blob: new Blob([buffer], { type: mime }), ext: mp4 ? 'mp4' : 'webm', mime };
  } catch (e) {
    try { await output.cancel(); } catch { /* already closed */ }
    throw e;
  } finally {
    sim.destroy();
  }
}

async function exportMediaRecorder(
  settings: Settings, w: number, h: number,
  onProgress: ProgressFn, isCancelled: () => boolean,
): Promise<ExportResult> {
  if (typeof MediaRecorder === 'undefined') throw new Error('Bu tarayıcı video kaydını desteklemiyor.');
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const renderer = new Renderer();
  renderer.sprites.loadPhoto(settings.photo);
  if (settings.photo) await new Promise((r) => setTimeout(r, 120));

  const fps = settings.fps;
  const stream = canvas.captureStream(fps);

  let ac: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  if (settings.soundMode !== 'off') {
    try {
      ac = new AudioContext();
      if (ac.state === 'suspended') await ac.resume();
      audioDest = ac.createMediaStreamDestination();
      const track = audioDest.stream.getAudioTracks()[0];
      if (track) stream.addTrack(track);
    } catch { ac = null; }
  }

  const candidates = [
    'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const mime = candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
  const rec = new MediaRecorder(stream, {
    ...(mime ? { mimeType: mime } : {}),
    videoBitsPerSecond: 9_000_000,
    audioBitsPerSecond: 128_000,
  });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

  const sim = new Sim(settings, { collectEvents: true });
  let evIdx = 0;
  const done = new Promise<Blob>((resolve, reject) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || 'video/webm' }));
    rec.onerror = () => reject(new Error('Kayıt hatası'));
  });
  rec.start(250);

  const start = performance.now();
  let acc = 0;
  let last = start;
  const maxMs = (settings.duration + 9) * 1000;
  try {
    while (!sim.finished) {
      if (isCancelled()) throw new ExportCancelled();
      if (performance.now() - start > maxMs) break;
      await new Promise((r) => requestAnimationFrame(r));
      const now = performance.now();
      acc += Math.min(0.12, (now - last) / 1000);
      last = now;
      let stepped = false;
      while (acc >= 1 / fps) {
        sim.step(1 / fps);
        acc -= 1 / fps;
        stepped = true;
      }
      if (stepped) {
        renderer.render(ctx, sim, w);
        if (ac && audioDest && ac.state === 'running') {
          while (evIdx < sim.events.length) {
            const ev = sim.events[evIdx++];
            try { scheduleEvent(ac, audioDest, ev, settings, ac.currentTime + 0.01); } catch { /* skip */ }
          }
        }
        onProgress({ progress: Math.min(0.95, sim.t / settings.duration), label: 'Gerçek zamanlı kayıt…' });
      }
    }
    await new Promise((r) => setTimeout(r, 180));
    rec.stop();
    const blob = await done;
    const isMp4 = (rec.mimeType || '').includes('mp4');
    return { blob, ext: isMp4 ? 'mp4' : 'webm', mime: rec.mimeType || 'video/webm' };
  } catch (e) {
    try { rec.stop(); } catch { /* noop */ }
    throw e;
  } finally {
    sim.destroy();
    stream.getTracks().forEach((t) => t.stop());
    if (ac) void ac.close().catch(() => undefined);
  }
}
