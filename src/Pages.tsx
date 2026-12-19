import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/useAuth";
import { SignIn } from "./components/SignIn/SignIn";
import { Feed } from "./pages/Feed";
import { Search } from "./pages/Search";
import { Settings } from "./pages/Settings";
import { Subscriptions } from "./pages/Subscriptions";
import { Watch } from "./pages/Watch";

export const Pages = () => {
  const { accessToken } = useAuth();

  if (!accessToken) return <SignIn />;

  return (
    <Routes>
      <Route path="/" element={<Feed />} />
      <Route path="/watch/:videoId" element={<Watch />} />
      <Route path="/search" element={<Search />} />
      <Route path="/subscriptions" element={<Subscriptions />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
