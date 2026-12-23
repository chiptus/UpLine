import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type Props = {
  message: string;
  onRetry: () => void;
};

export function RediffFailedAlert({ message, onRetry }: Props) {
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>
        Couldn't refresh the preview for your stage choice
      </AlertTitle>
      <AlertDescription className="space-y-2">
        <p>{message}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry preview
        </Button>
      </AlertDescription>
    </Alert>
  );
}
