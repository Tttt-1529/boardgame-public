import type { Metadata } from "next";
import "./globals.css";
import "./fcm.css";
import './lobby.css';
import GamesNav from './games-nav';
import {PlayerProfile} from './player-profile';

export const metadata: Metadata = {
  title: "桌游大全 · 策略经营、德州扑克与四川麻将",
  description: "按玩法选择桌游：策略经营、原创德式游戏、德州扑克与四川麻将。部分新游戏提供本机人机试玩。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased"><PlayerProfile><GamesNav/>{children}</PlayerProfile></body>
    </html>
  );
}
