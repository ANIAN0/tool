"use client";

import Link from "next/link";

import { useState, useRef, useEffect } from "react";
import {
  Maximize,
  Minimize,
  Timer,
  Settings,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  ListMusic,
  X,
  MapPin,
  ChevronDown,
  Waves,
  CloudRain,
  Wind,
  Check,
  ArrowUpRight,
  RotateCcw,
} from "lucide-react";
import { ambience } from "./ambience";
import "./station.css";

const tracks = [
  ["黄昏列车", "Sunset Express", "落日海岸"],
  ["星河入梦", "Midnight Lake", "星夜湖畔"],
  ["雨中的信", "Rainy Letters", "山间小站"],
];
const sounds = [Waves, CloudRain, Wind];
const pad = (n: number) => String(n).padStart(2, "0");
const glyphs: Record<string, number[]> = {
  "0": [14, 27, 27, 27, 27, 27, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 27, 3, 6, 12, 24, 31],
  "3": [30, 3, 3, 14, 3, 3, 30],
  "4": [6, 14, 30, 27, 31, 6, 6],
  "5": [31, 24, 24, 30, 3, 27, 14],
  "6": [14, 24, 24, 30, 27, 27, 14],
  "7": [31, 3, 6, 6, 12, 12, 12],
  "8": [14, 27, 27, 14, 27, 27, 14],
  "9": [14, 27, 27, 15, 3, 3, 14],
  ":": [0, 3, 3, 0, 3, 3, 0],
  "-": [0, 0, 0, 14, 0, 0, 0],
};
function Clock({ value }: { value: string }) {
  return (
    <svg
      viewBox="0 0 27 7"
      role="img"
      aria-label={value}
      shapeRendering="crispEdges"
    >
      {Array.from(value, (c, index) => (
        <g key={index} transform={`translate(${[0, 6, 9, 16, 22][index]} 0)`}>
          {glyphs[c].map((bits, y) =>
            Array.from({ length: 5 }, (_, x) =>
              bits & (16 >> x) ? (
                <rect key={y * 5 + x} x={x} y={y} width="1" height="1" />
              ) : null,
            ),
          )}
        </g>
      ))}
    </svg>
  );
}

const titles = {
  scene: "切换场景",
  mix: "环境音",
  tracks: "播放列表",
  timer: "专注计时",
  settings: "电台设置",
  volume: "音乐音量",
};
type Panel = keyof typeof titles;

export default function Station() {
  const [now, setNow] = useState(0);
  const [scene, setScene] = useState(0);
  const [track, setTrack] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(65);
  const [levels, setLevels] = useState([0, 0, 0]);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [full, setFull] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [clock, setClock] = useState(true);
  const [motion, setMotion] = useState(true);
  const [minutes, setMinutes] = useState(25);
  const [end, setEnd] = useState(0);
  const [paused, setPaused] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const mixer = useRef<ReturnType<typeof ambience> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const sync = () => setFull(!!document.fullscreenElement);
    const id = setInterval(tick, 500);
    tick();
    document.addEventListener("fullscreenchange", sync);
    return () => {
      clearInterval(id);
      document.removeEventListener("fullscreenchange", sync);
      void mixer.current?.close();
    };
  }, []);
  function open(p: Panel) {
    setPanel(p);
    dialog.current?.showModal();
  }
  function close() {
    dialog.current?.close();
  }
  function play(index: number) {
    const audio = player.current!;
    setError(false);
    if (!audio.src || index !== track) {
      audio.src = `/station/${index}.mp3`;
      setTrack(index);
    }
    audio.volume = volume / 100;
    audio.play().catch((e) => {
      if (e.name !== "AbortError") setError(true);
    });
  }
  function adjust(i: number, value: number) {
    mixer.current ??= ambience();
    mixer.current.set(i, value);
    setLevels(levels.map((v, j) => (i === j ? value : v)));
  }

  const date = new Date(now);
  const active = !!end || paused !== null;
  const left = end
    ? Math.max(0, Math.ceil((end - now) / 1000))
    : (paused ?? minutes * 60);
  const countdown = pad(Math.floor(left / 60)) + ":" + pad(left % 60);
  const time = now
    ? pad(date.getHours()) + ":" + pad(date.getMinutes())
    : "--:--";
  function reset() {
    setEnd(0);
    setPaused(null);
  }
  function toggleTimer() {
    if (end) {
      setPaused(left);
      setEnd(0);
    } else {
      setEnd(Date.now() + left * 1000);
      setPaused(null);
      close();
    }
  }

  async function fullscreen() {
    if (immersive) return setImmersive(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setImmersive(true);
    }
  }

  return (
    <main className="station" data-motion={motion} data-immersive={immersive}>
      {tracks.map((t, i) => (
        <div
          key={t[2]}
          className="vista"
          style={{
            backgroundImage: `url(/station/${i}.webp)`,
            opacity: +(i === scene),
          }}
        />
      ))}
      <div className="dust" aria-hidden>
        {Array.from({ length: 36 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              top: ((i * 71) % 100) + "%",
              animationDelay: -i * 0.81 + "s",
            }}
          />
        ))}
      </div>
      <header>
        <h1>
          猫站电台 <small>NEKO FM</small>
        </h1>
        <nav>
          <button className="pill" onClick={() => open("timer")}>
            <Timer size={19} />
            {active ? countdown : "专注计时"}
          </button>
          <button aria-label="设置" onClick={() => open("settings")}>
            <Settings />
          </button>
          <button
            aria-label={full || immersive ? "退出全屏" : "全屏"}
            onClick={fullscreen}
          >
            {full || immersive ? <Minimize /> : <Maximize />}
          </button>
        </nav>
      </header>
      {(clock || active) && (
        <section className="time">
          <Clock value={active ? countdown : time} />
          {active ? (
            <button className="pill" onClick={left ? toggleTimer : reset}>
              {!left
                ? "专注完成，休息一下吧"
                : end
                  ? "专注中 · 暂停"
                  : "已暂停 · 继续"}
            </button>
          ) : (
            now > 0 && (
              <p>
                {date.getMonth() + 1}月{date.getDate()}日　星期
                {"日一二三四五六"[date.getDay()]}
              </p>
            )
          )}
        </section>
      )}
      <footer>
        <button className="location" onClick={() => open("scene")}>
          <MapPin size={19} />
          {tracks[scene][2]}
          <ChevronDown size={16} />
        </button>
        <section className="deck">
          <audio
            ref={player}
            preload="none"
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => play((track + 1) % 3)}
          />
          <button className="song" onClick={() => open("tracks")}>
            <span
              className="cover"
              style={{ backgroundImage: `url(/station/${track}.webp)` }}
            />
            <span>
              {tracks[track][0]}
              <small>{error ? "播放失败，请重试" : tracks[track][1]}</small>
            </span>
          </button>
          <div className="transport">
            <button aria-label="上一首" onClick={() => play((track + 2) % 3)}>
              <SkipBack />
            </button>
            <button
              className="play"
              aria-label={playing ? "暂停" : "播放"}
              onClick={() => (playing ? player.current?.pause() : play(track))}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button aria-label="下一首" onClick={() => play((track + 1) % 3)}>
              <SkipForward />
            </button>
          </div>
          <button aria-label="播放列表" onClick={() => open("tracks")}>
            <ListMusic />
          </button>
          <button aria-label="音乐音量" onClick={() => open("volume")}>
            {volume ? <Volume2 /> : <VolumeX />}
          </button>
        </section>
        <button className="mix" onClick={() => open("mix")}>
          <SlidersHorizontal size={19} />
          环境音{levels.some(Boolean) && " •"}
        </button>
      </footer>
      <dialog
        ref={dialog}
        aria-label={panel ? titles[panel] : ""}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <article>
          <h2>
            {panel && titles[panel]}
            <button aria-label="关闭" onClick={close}>
              <X />
            </button>
          </h2>
          {(panel === "scene" || panel === "tracks") &&
            tracks.map((t, i) => (
              <button
                className="row"
                key={i}
                onClick={() => {
                  if (panel === "scene") setScene(i);
                  else play(i);
                  close();
                }}
              >
                <span
                  className="cover"
                  style={{ backgroundImage: `url(/station/${i}.webp)` }}
                />
                {panel === "scene" ? t[2] : t[0]}
                {(panel === "scene" ? scene : track) === i && <Check />}
              </button>
            ))}
          {panel === "mix" &&
            sounds.map((Icon, i) => (
              <label key={i}>
                <Icon />
                {["海浪", "细雨", "晚风"][i]}
                <input
                  type="range"
                  value={levels[i]}
                  onChange={(e) => adjust(i, +e.target.value)}
                />
                {levels[i]}
              </label>
            ))}
          {panel === "volume" && (
            <label>
              <Volume2 />
              <input
                type="range"
                aria-label="音乐音量"
                value={volume}
                onChange={(e) => {
                  setVolume(+e.target.value);
                  player.current!.volume = +e.target.value / 100;
                }}
              />
              {volume}
            </label>
          )}
          {panel === "settings" && (
            <>
              <label>
                显示时钟
                <input
                  type="checkbox"
                  checked={clock}
                  onChange={() => setClock(!clock)}
                />
              </label>
              <label>
                漂浮光点
                <input
                  type="checkbox"
                  checked={motion}
                  onChange={() => setMotion(!motion)}
                />
              </label>
              <Link href="/chats/new" prefetch={false}>
                Eve 工作台
                <ArrowUpRight />
              </Link>
            </>
          )}
          {panel === "timer" && (
            <>
              <strong>{countdown}</strong>
              <div className="choices">
                {[15, 25, 45, 60].map((m) => (
                  <button
                    key={m}
                    aria-pressed={minutes === m}
                    onClick={() => {
                      reset();
                      setMinutes(m);
                    }}
                  >
                    {m} 分
                  </button>
                ))}
              </div>
              <div className="choices">
                <button className="start" onClick={left ? toggleTimer : reset}>
                  {!left
                    ? "完成"
                    : end
                      ? "暂停专注"
                      : active
                        ? "继续专注"
                        : "开始专注"}
                </button>
                <button aria-label="重置" onClick={reset}>
                  <RotateCcw />
                </button>
              </div>
            </>
          )}
        </article>
      </dialog>
    </main>
  );
}
