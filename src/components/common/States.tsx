import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SearchX } from "lucide-react";
export function EmptyState({
  title = "No buses found",
  detail = "Try changing your filters or pickup location.",
}: {
  title?: string;
  detail?: string;
}) {
  return (
    <div className="py-20 text-center">
      <SearchX className="mx-auto mb-4 size-10 text-muted-foreground" />
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-3 text-muted-foreground">{detail}</p>
    </div>
  );
}
export function PageError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="container-page py-20">
      <h1 className="text-3xl">We couldn’t load this page</h1>
      <Button
        className="mt-5"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}
export function PageNotFound() {
  return (
    <div className="container-page py-20">
      <h1 className="text-3xl">Listing not found</h1>
      <Button asChild className="mt-5">
        <Link to="/buses">Explore buses</Link>
      </Button>
    </div>
  );
}
export const boundaries = { errorComponent: PageError, notFoundComponent: PageNotFound };
