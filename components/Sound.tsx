"use client";

import { useEffect, useRef, useState } from "react";

/** The sound of the sea, made from filtered noise. Off until someone asks for it. */
export function Sound() {
  const [on, setOn] = useState(false);
  const audio = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);

  useEffect(() => () => void audio.current?.ctx.close(), []);

  const toggle = () => {
    if (!audio.current) {
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let brown = 0;
      for (let i = 0; i < data.length; i++) {
        brown = (brown + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        data[i] = brown * 3.2;
      }
      // Two swells of different length, so the pattern never quite repeats
      for (const [seconds, pitch] of [
        [9, 520],
        [13.5, 900],
      ]) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = pitch;
        const swell = ctx.createGain();
        swell.gain.value = 0.5;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 1 / seconds;
        const depth = ctx.createGain();
        depth.gain.value = 0.38;
        lfo.connect(depth).connect(swell.gain);
        source.connect(filter).connect(swell).connect(gain);
        source.start(0, Math.random() * 5);
        lfo.start();
      }
      audio.current = { ctx, gain };
    }
    const { ctx, gain } = audio.current;
    void ctx.resume();
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(on ? 0 : 0.35, ctx.currentTime, 0.5);
    setOn(!on);
  };

  return (
    <button type="button" className="sound" aria-pressed={on} onClick={toggle}>
      Sound {on ? "on" : "off"}
    </button>
  );
}
