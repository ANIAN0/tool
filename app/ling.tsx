"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Gift,
  Music2,
  Heart,
  Hand,
  Send,
  Smile,
  Maximize,
  Minimize,
  Settings2,
  Volume2,
  VolumeX,
  History,
  X,
  AudioLines,
  Sparkles,
  ChevronRight,
  Pause,
  Play,
  PenLine,
  Star,
  Flower2,
  CakeSlice,
  Radio,
  MessagesSquare,
} from "lucide-react";
import { answer, type Turn } from "./ling-chat";
import "./ling.css";

const hello = "晚上好呀，终于等到你啦！今天有什么想和聆聆分享的吗？";
const titles = {
  gift: "送一份心意",
  music: "一起听歌",
  settings: "偏好设置",
  history: "聊天记录",
  emoji: "表情",
  clear: "清空聊天记录",
  bond: "心动等级",
};
type Panel = keyof typeof titles;
const songs = ["黄昏列车", "星河入梦", "雨中的信"];
const gifts = [
  ["星星糖", "哇，是星星糖！我要留一颗，等下次登台前再吃。"],
  ["月光花", "好漂亮……我想把它夹进写歌的本子里，这一页就留给你啦。"],
  ["草莓蛋糕", "被你发现我排练完会饿了！最上面那颗草莓分给你。"],
];
const pats = [
  "哎呀，月牙发夹都要被你摸歪啦……再摸一下也可以。",
  "嘘，别动。你头顶也落了一颗星星，我帮你摘下来。",
  "好舒服呀。忙了一整天，终于可以把耳返摘下来休息一会儿了。",
];
const key = "ling.rooftop.v1";

export default function Ling() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [points, setPoints] = useState(0);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");
  const [lyrics, setLyrics] = useState(false);
  const [panel, setPanel] = useState<Panel>("settings");
  const [track, setTrack] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState(false);
  const [full, setFull] = useState(false);
  const [hide, setHide] = useState(false);
  const [motion, setMotion] = useState(true);
  const [reaction, setReaction] = useState("");
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const player = useRef<HTMLAudioElement>(null);
  const count = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toast = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = turns.at(-1);
  const reply = latest?.reply ?? hello;
  const level = Math.floor(points / 20) + 1;

  useEffect(() => {
    function restore() {
      try {
        const saved = JSON.parse(localStorage.getItem(key) || "null");
        if (
          saved &&
          Array.isArray(saved.turns) &&
          saved.turns.every(
            (t: Turn) =>
              typeof t?.reply === "string" && typeof t.user === "string",
          )
        ) {
          setTurns(saved.turns.slice(-60));
          setPoints(Number(saved.points) || 0);
        }
      } catch {}
    }
    const sync = () => setFull(!!document.fullscreenElement);
    restore();
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      clearTimeout(timer.current);
      clearTimeout(toast.current);
      window.speechSynthesis?.cancel();
    };
  }, []);
  function show(message: string) {
    clearTimeout(toast.current);
    setNotice(message);
    toast.current = setTimeout(() => setNotice(""), 2600);
  }
  function open(name: Panel) {
    setPanel(name);
    dialog.current?.showModal();
  }
  function close() {
    dialog.current?.close();
  }
  function speak(line: string) {
    if (!window.speechSynthesis) {
      show("此浏览器不支持朗读");
      return;
    }
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(line);
    speech.lang = "zh-CN";
    speech.pitch = 1.15;
    speech.onerror = (e) => {
      if (e.error !== "interrupted" && e.error !== "canceled")
        show("无法朗读，请检查系统中文语音");
    };
    window.speechSynthesis.speak(speech);
  }
  function save(list: Turn[], score: number) {
    setTurns(list);
    setPoints(score);
    try {
      localStorage.setItem(key, JSON.stringify({ turns: list, points: score }));
    } catch {
      show("无法保存到本机");
    }
  }
  function finish(turn: Turn, heart = false) {
    save([...turns, turn].slice(-60), points + 1);
    if (voice) speak(turn.reply);
    clearTimeout(timer.current);
    setReaction(heart ? "love" : "");
    if (heart) timer.current = setTimeout(() => setReaction(""), 4200);
  }
  function pat() {
    if (pending) return;
    finish(
      { user: "摸摸头", reply: pats[count.current++ % pats.length] },
      true,
    );
  }
  async function send() {
    const text = draft.trim();
    if (!text || pending) return;
    setDraft("");
    setPending(text);
    const turn = await answer(text, turns, lyrics);
    setPending("");
    setLyrics(false);
    finish(turn, lyrics || /喜欢|可爱|谢谢|开心/.test(text));
  }
  function play(i: number) {
    const audio = player.current!;
    if (i !== track || !audio.src) audio.src = "/station/" + i + ".mp3";
    setTrack(i);
    audio.volume = 0.38;
    audio.play().catch((e) => {
      if (e.name !== "AbortError") show("音轨加载失败，请重试");
    });
  }
  function selectSong(i: number) {
    if (playing && track === i) {
      player.current?.pause();
      return;
    }
    play(i);
    close();
    if (!pending)
      finish({
        user: "点歌 · " + songs[i],
        reply: [
          "这是我写给末班车的旋律。听见了吗？夕阳慢慢沉进海里了。",
          "今晚的星空，刚好适合这首《星河入梦》。陪我听到最后一个音符吧。",
          "听，吉他像不像雨滴敲在窗沿上？这封信是写给雨天的。",
        ][i],
      });
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setHide(true);
    }
  }
  return (
    <main className="ling" data-motion={motion} data-hide={hide}>
      <div className="sky">
        <div className="portrait" />
        <div className="portrait sing" style={{ opacity: +playing }} />
        <div className="portrait love" style={{ opacity: +!!reaction }} />
        {Array.from({ length: 26 }, (_, i) => (
          <i
            key={i}
            style={{
              top: ((i * 43) % 96) + "%",
              left: ((i * 77) % 100) + "%",
              animationDelay: -i * 0.69 + "s",
            }}
          />
        ))}
      </div>
      <audio
        ref={player}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => play((track + 1) % 3)}
      />
      <header>
        <div>
          <h1>
            月聆聆<small>YUE LINGLING</small>
          </h1>
          <button className="bond" onClick={() => open("bond")}>
            <Heart size={17} fill="currentColor" />
            Lv.{level}
            <span>
              <i style={{ width: (points % 20) * 5 + "%" }} />
            </span>
          </button>
        </div>
        <nav>
          <button
            title={voice ? "关闭朗读" : "开启朗读"}
            aria-label={voice ? "关闭朗读" : "开启朗读"}
            onClick={() => {
              if (voice) window.speechSynthesis?.cancel();
              else speak(reply);
              setVoice(!voice);
            }}
          >
            {voice ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            title="聊天记录"
            aria-label="聊天记录"
            onClick={() => open("history")}
          >
            <History />
          </button>
          <button
            title="设置"
            aria-label="设置"
            onClick={() => open("settings")}
          >
            <Settings2 />
          </button>
          <button
            title="全屏"
            aria-label={full ? "退出全屏" : "全屏"}
            onClick={fullscreen}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </nav>
      </header>
      <button
        className="touch"
        aria-label="轻触月聆聆"
        disabled={!!pending}
        onClick={pat}
      />
      {reaction && (
        <div className="hearts" key={points}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Heart
              key={i}
              fill="currentColor"
              style={{ animationDelay: i * 0.16 + "s" }}
            />
          ))}
        </div>
      )}
      <aside>
        <button onClick={pat} disabled={!!pending}>
          <span>
            <Hand />
          </span>
          摸摸头
        </button>
        <button onClick={() => open("gift")} disabled={!!pending}>
          <span>
            <Gift />
          </span>
          送礼物
        </button>
        <button onClick={() => open("music")}>
          <span>
            <Music2 />
          </span>
          {playing ? "播放中" : "点歌"}
        </button>
      </aside>
      {playing && (
        <button className="now" onClick={() => player.current?.pause()}>
          <AudioLines />
          {songs[track]}
          <Pause size={15} />
        </button>
      )}
      <section className="talk">
        <div className="speech">
          <div className="name">
            <span>✦</span> 月聆聆 <AudioLines size={19} />
            {latest?.local && !pending && <small>本地回应</small>}
          </div>
          <div aria-live="polite" key={pending || points} className="line">
            {pending ? (
              <>
                <small>{pending}</small>
                <b>{lyrics ? "聆聆正在写歌" : "聆聆正在想"}…</b>
              </>
            ) : (
              reply
            )}
          </div>
          <button
            className="replay"
            aria-label="朗读这句话"
            title="朗读这句话"
            onClick={() => speak(reply)}
            disabled={!!pending}
          >
            <Volume2 size={20} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <button
            type="button"
            className="write"
            aria-pressed={lyrics}
            disabled={!!pending}
            onClick={() => {
              setLyrics(!lyrics);
              input.current?.focus();
            }}
          >
            <PenLine size={17} />
            {lyrics ? "取消写词" : "写句歌词"}
          </button>
          <input
            aria-label="对月聆聆说"
            ref={input}
            maxLength={300}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={lyrics ? "给聆聆一句灵感…" : "和聆聆说点什么吧…"}
          />
          <button type="button" aria-label="表情" onClick={() => open("emoji")}>
            <Smile />
          </button>
          <button
            className="send"
            aria-label="发送"
            disabled={!!pending || !draft.trim()}
          >
            <Send size={21} />
          </button>
        </form>
      </section>
      {hide && (
        <button className="back" onClick={() => setHide(false)}>
          显示界面
        </button>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
      <dialog
        ref={dialog}
        aria-label={titles[panel]}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <article>
          <h2>
            {titles[panel]}
            <button onClick={close} aria-label="关闭">
              <X />
            </button>
          </h2>
          {panel === "gift" && (
            <div className="gifts">
              {[Star, Flower2, CakeSlice].map((Icon, i) => (
                <button
                  key={i}
                  onClick={() => {
                    close();
                    finish(
                      { user: "送出" + gifts[i][0], reply: gifts[i][1] },
                      true,
                    );
                  }}
                >
                  <Icon />
                  {gifts[i][0]}
                </button>
              ))}
            </div>
          )}
          {panel === "music" &&
            songs.map((s, i) => (
              <button className="item" key={s} onClick={() => selectSong(i)}>
                <i
                  style={{ backgroundImage: "url(/station/" + i + ".webp)" }}
                />
                {s}
                {playing && track === i ? <Pause /> : <Play />}
              </button>
            ))}
          {panel === "emoji" && (
            <div className="emojis">
              {Array.from("🌙✨🥰💜🥹🎧🎹🌸🌠😊🎤🫶").map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    if (draft.length + c.length <= 300) setDraft(draft + c);
                    close();
                    input.current?.focus();
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          {panel === "history" && (
            <>
              <div className="log">
                {turns
                  .slice()
                  .reverse()
                  .map((t, i) => (
                    <div key={i}>
                      <b>你</b>
                      <p>{t.user}</p>
                      <b>月聆聆{t.local ? " · 本地回应" : ""}</b>
                      <p>{t.reply}</p>
                    </div>
                  ))}
                <p>{hello}</p>
              </div>
              <small>本机最近 60 次互动 · 新消息在前</small>
              {turns.length > 0 && (
                <button
                  className="item"
                  disabled={!!pending}
                  onClick={() => open("clear")}
                >
                  清空记录
                </button>
              )}
            </>
          )}
          {panel === "clear" && (
            <>
              <p>删除这台设备上的聊天记录？心动等级会保留。</p>
              <button
                className="item"
                onClick={() => {
                  save([], points);
                  close();
                }}
              >
                确认清空
              </button>
            </>
          )}
          {panel === "bond" && (
            <>
              <p>与月聆聆互动一次，收集一颗心。每 20 颗心升一级。</p>
              <div className="item">
                <Heart fill="pink" /> Lv.{level} · {points % 20} / 20
              </div>
            </>
          )}
          {panel === "settings" && (
            <>
              <label className="item">
                <Sparkles />
                星光动效
                <input
                  type="checkbox"
                  checked={motion}
                  onChange={() => setMotion(!motion)}
                />
              </label>
              <button
                className="item"
                onClick={() => {
                  close();
                  setHide(true);
                }}
              >
                <Maximize />
                隐藏界面
                <ChevronRight />
              </button>
              <Link className="item" href="/radio">
                <Radio />
                猫站电台
                <ChevronRight />
              </Link>
              <Link className="item" href="/chats/new" prefetch={false}>
                <MessagesSquare />
                Eve 工作台
                <ChevronRight />
              </Link>
              <small>
                月聆聆是虚拟角色。发送文字时，最近四轮对话会随消息交给 AI
                生成回复。朗读使用设备语音。
              </small>
            </>
          )}
        </article>
      </dialog>
    </main>
  );
}
