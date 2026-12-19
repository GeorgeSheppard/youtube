import { useAuth } from "@/auth/useAuth";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

export const SignIn = () => {
  const { signIn, expired, error, isSigningIn } = useAuth();

  return (
    <div className="flex justify-center pt-16">
      <Card className="flex flex-col gap-4 p-8 max-w-md text-center">
        <h1 className="text-2xl font-semibold">
          {expired ? "Your session ended" : "Your subscriptions, nothing else"}
        </h1>
        <p className="text-muted-foreground font-light text-balance">
          {expired
            ? "Google sign-ins last about an hour. Sign in again to carry on."
            : "A short feed of recent videos from the channels you follow. When you reach the end, you're done."}
        </p>
        <Button size="lg" onClick={signIn} disabled={isSigningIn}>
          {isSigningIn ? "Signing in…" : "Sign in with Google"}
        </Button>
        {error && <p className="text-destructive text-sm">{error}</p>}
        <p className="text-xs text-muted-foreground">
          Read-only access. Everything stays in this browser.
        </p>
      </Card>
    </div>
  );
};
