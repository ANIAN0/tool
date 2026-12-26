import { getSupabaseAccessToken } from "./lib/supabase-anonymous-auth";

export type Turn = { user: string; reply: string; local?: boolean };

function offline(text: string, lyrics: boolean, turns: Turn[]) {
  const line = Array.from(text).slice(0, 16).join("");
  if (lyrics) {
    const endings = [
      "窗台上的月亮，也跟着轻轻晃。",
      "把这秒折成船，明天就靠岸。",
      "谁把路灯调暗，留一盏给期盼。",
      "我把它谱成星光，轻轻唱给你。",
    ];
    const index =
      Array.from(line).reduce((n, c) => n + c.charCodeAt(0), turns.length) %
      endings.length;
    if (/雨|伞/.test(text))
      return line + "，\n屋檐替我数着拍，等你撑伞走过来。";
    if (/云|夕阳|晚霞/.test(text))
      return line + "，\n天边冒着气泡，黄昏一口喝掉。";
    return line + "，\n" + endings[index];
  }
  const name = text.match(
    /^(?:我叫|叫我|我是)([\u4e00-\u9fa5a-zA-Z0-9]{1,10})[。！!~]?$/,
  )?.[1];
  if (name)
    return (
      name + "，记住啦！要是你来听我的演唱会，我会在安可的时候念出你的名字。"
    );
  if (/我叫什么|记得我/.test(text)) {
    const last = turns
      .slice()
      .reverse()
      .find((t) => /^(我叫|叫我)/.test(t.user));
    return last
      ? "你上次说「" + last.user + "」，我记得呢。"
      : "好像还没有告诉过我呢。你可以说「叫我小星」这样的话。";
  }
  if (/喜欢你|爱你|可爱|漂亮|好看|想你/.test(text))
    return "糟糕，耳返里全是我的心跳声！这句夸奖，可以让我偷偷写进副歌吗？";
  if (/你是谁|介绍|名字|几岁/.test(text))
    return "我是月聆聆，22 岁的虚拟歌手。名字里的两个聆，一个听旋律，一个听你。";
  if (/开心|好事|高兴|成功/.test(text) && !text.includes("不开心"))
    return "好耶！我把琴凳往旁边挪了一点，快坐过来讲讲今天最开心的那一秒。";
  if (/故事|天台|在干嘛|在做什么/.test(text))
    return "刚在天台录风声，一只猫跳上了琴键。要把它的爪印留在前奏里吗？";
  if (turns.at(-1)?.reply.includes("爪印"))
    return /不要|不留|算了/.test(text)
      ? "好，那就让它当封面模特。小家伙已经趴在谱架上睡着啦。"
      : "那就这么定啦！曲名叫《猫步升C》，作曲署名写我们三个。";
  if (/累|烦|难过|不开心|焦虑|伤心/.test(text))
    return "今天辛苦啦。要不要和我在这儿坐一会儿？晚风很轻，可以慢慢说。";
  if (/晚安|睡觉/.test(text))
    return "晚安。今晚最后一颗星星，替我留在你的窗边吧。";
  if (/你好|嗨|哈喽|hello|\bhi\b/i.test(text))
    return "嗨，我是月聆聆！刚才还在试麦，幸好没让你听到我跑调的那一句。";
  if (/音乐|歌|旋律/.test(text))
    return "我最近在听《星河入梦》。点一下「点歌」，我们可以一起听。";
  return [
    "耳机里只剩沙沙声了……换个频道吧，问问我「在干嘛」？",
    "自由聊天的信号断啦。试试「写句歌词」，给我一个今天见过的画面。",
    "暂时没连上聊天频道。想听听我的天台故事吗？",
  ][turns.length % 3];
}

export async function answer(
  user: string,
  turns: Turn[],
  lyrics: boolean,
): Promise<Turn> {
  const history = turns.slice(-4).flatMap((t) => [
    { role: "user", content: t.user },
    { role: "assistant", content: t.reply },
  ]);
  const signal = AbortSignal.timeout(18000);
  try {
    const token = await Promise.race([
      getSupabaseAccessToken(),
      new Promise<never>((_, reject) =>
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        }),
      ),
    ]);
    const res = await fetch("/api/ling", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({
        messages: [...history, { role: "user", content: user }],
        lyrics,
      }),
      signal,
    });
    if (res.ok) {
      const { reply } = await res.json();
      if (reply) return { user, reply };
    }
  } catch {
    /* The local interactions also work without an account or network. */
  }
  return { user, reply: offline(user, lyrics, turns), local: true };
}
