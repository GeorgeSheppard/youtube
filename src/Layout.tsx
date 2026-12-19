import { PropsWithChildren } from "react";
import { Header } from "./components/Header/Header";

export const Layout = ({ children }: PropsWithChildren<object>) => {
  return (
    <div className="flex flex-col gap-6 min-h-full w-full mx-auto py-0 px-6 max-w-screen-xl">
      <Header />
      <main className="flex-grow pb-12">{children}</main>
    </div>
  );
};
