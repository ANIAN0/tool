import Ling from "./ling";

export const metadata = {
  title: "月聆聆 · 星夜来电",
  description:
    "和虚拟歌手月聆聆在天台相遇。聊聊今天，听首歌，把你的心情写进歌词。",
  icons: { icon: "/ling/moon.svg" },
};

export default function Page() {
  return <Ling />;
}
