import { Contact } from "@/components/Contact";
import { ProjectList } from "@/components/ProjectList";

export const metadata = {
  title: "Work by Vinira Jayasingha",
  description: "Seven products by Vinira Jayasingha, each with the problem it solves, how it was built and the stack behind it.",
};

export default function ProjectsPage() {
  return (
    <main id="main">
      <ProjectList />
      <Contact heading="Have something worth building?" />
    </main>
  );
}
