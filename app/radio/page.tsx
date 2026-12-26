import Station from "../station";

export const metadata = {
  title: "猫站电台 · Neko FM",
  description: "听一首歌，在海边等下一班列车。像素风景、环境音和专注时钟。",
  icons: { icon: "/station/cat.svg" },
};

export default function Page() {
  return <Station />;
}
