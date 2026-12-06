import { ErrorPanel } from "@/components/layout/ErrorPanel";

export const metadata = { title: "Page not found" };

export default function AppNotFound() {
  return (
    <ErrorPanel code="404" title="Record or page not found" actions="navigate"
      message="The page you requested does not exist, has been moved, or you do not have access to it. If you followed a link to a trainee record, check that it belongs to your department." />
  );
}
