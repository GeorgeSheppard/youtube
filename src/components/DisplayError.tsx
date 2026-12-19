import { errorMessage } from "@/lib/errors";

export const DisplayError = ({ error }: { error: unknown }) => (
  <p className="text-destructive font-light" role="alert">
    {errorMessage(error)}
  </p>
);
