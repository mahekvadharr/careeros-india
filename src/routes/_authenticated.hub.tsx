import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/hub")({
  head: () => ({ meta: [{ title: "Aurania — CareerOS" }] }),
  component: () => null,
});
