import { Link } from "react-router-dom";

export const Logo = () => (
  <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
    <img src="/favicon.svg" alt="" width={24} height={24} />
    Feed
  </Link>
);
